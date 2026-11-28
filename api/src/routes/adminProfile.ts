import { Hono } from 'hono'
import { desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { auditLogs, loginEvents, profileMedia, users } from '@brightstart/db'
import { recordAuditLog } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import { getSignedProfileObjectUrl } from '../lib/s3.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'

export const adminProfileRoutes = new Hono<{ Variables: AuthVariables }>()

adminProfileRoutes.use('/admin/profile', requireAdmin)

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(70),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^\+[1-9][0-9]{1,14}$/.test(v),
      'Phone must be in E.164 format (e.g. +233241234567)',
    )
    .nullable()
    .optional(),
})

function extractPgCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null
  if ('code' in err && typeof err.code === 'string') return err.code
  if ('cause' in err) return extractPgCode(err.cause)
  return null
}

async function resolveAvatarUrl(avatarMediaAssetId: string | null): Promise<string | null> {
  if (!avatarMediaAssetId) return null
  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, avatarMediaAssetId))
    .limit(1)
  if (!asset || asset.status !== 'ready') return null
  return getSignedProfileObjectUrl(asset.objectKey)
}

async function buildProfilePayload(userId: string) {
  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  if (!userRow) return null

  const [avatarUrl, recentLogins, loginCountRows, auditCountRows] = await Promise.all([
    resolveAvatarUrl(userRow.avatarMediaAssetId),
    db
      .select({
        id: loginEvents.id,
        ipAddress: loginEvents.ipAddress,
        loggedInAt: loginEvents.loggedInAt,
      })
      .from(loginEvents)
      .where(eq(loginEvents.userId, userId))
      .orderBy(desc(loginEvents.loggedInAt))
      .limit(5),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginEvents)
      .where(eq(loginEvents.userId, userId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(eq(auditLogs.actorId, userId)),
  ])

  const authProvider =
    userRow.workosId.startsWith('user_dev_') || userRow.workosId.startsWith('user_prov_')
      ? 'dev_bypass'
      : 'workos'

  return {
    id: userRow.id,
    name: userRow.fullName,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    isActive: userRow.isActive,
    avatarUrl,
    authProvider,
    createdAt: userRow.createdAt.toISOString(),
    updatedAt: userRow.updatedAt.toISOString(),
    stats: {
      totalLogins: loginCountRows[0]?.count ?? 0,
      actionsRecorded: auditCountRows[0]?.count ?? 0,
    },
    recentLogins: recentLogins.map((r) => ({
      id: r.id,
      ipAddress: r.ipAddress ?? null,
      loggedInAt: r.loggedInAt.toISOString(),
    })),
  }
}

adminProfileRoutes.get('/admin/profile', async (c) => {
  const sessionUser = c.get('user')
  const profile = await buildProfilePayload(sessionUser.id)
  if (!profile) {
    return c.json({ error: 'Account not found' }, 404)
  }
  return c.json({ ok: true, profile })
})

adminProfileRoutes.patch('/admin/profile', async (c) => {
  const sessionUser = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = updateProfileSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update' }, 400)
  }

  const { fullName, phone } = parsed.data

  try {
    await db
      .update(users)
      .set({
        fullName,
        phone: phone?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, sessionUser.id))

    await recordAuditLog({
      actorId: sessionUser.id,
      actorRole: sessionUser.role,
      action: 'identity.profile_updated',
      entitySchema: 'identity',
      entityTable: 'users',
      entityId: sessionUser.id,
      metadata: { fullName },
    })

    const profile = await buildProfilePayload(sessionUser.id)
    return c.json({ ok: true, profile })
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'This phone number is already linked to another account.' }, 409)
    }
    throw err
  }
})
