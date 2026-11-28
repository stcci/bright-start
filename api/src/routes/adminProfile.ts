import { Hono } from 'hono'
import { desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { auditLogs, loginEvents, profileMedia, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import { getSignedProfileObjectUrl } from '../lib/s3.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'
import {
  extractWorkosErrorMessage,
  getWorkOS,
  isRealWorkosUserId,
  isWorkOSConfigured,
  splitFullName,
} from '../lib/workos.ts'

export const adminProfileRoutes = new Hono<{ Variables: AuthVariables }>()

adminProfileRoutes.use('/admin/profile', requireAdmin)
adminProfileRoutes.use('/admin/profile/*', requireAdmin)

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
    const [existing] = await db
      .select({ workosId: users.workosId })
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1)

    await db
      .update(users)
      .set({
        fullName,
        phone: phone?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, sessionUser.id))

    if (existing && isWorkOSConfigured() && isRealWorkosUserId(existing.workosId)) {
      const workos = getWorkOS()
      const { firstName, lastName } = splitFullName(fullName)
      await workos.userManagement
        .updateUser({ userId: existing.workosId, firstName, lastName })
        .catch(() => {})
    }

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

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(200),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'New password must be 128 characters or fewer'),
})

adminProfileRoutes.post('/admin/profile/password', async (c) => {
  const sessionUser = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = changePasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input.' }, 400)
  }

  if (!isWorkOSConfigured()) {
    return c.json({ error: 'Password changes require the authentication service to be configured.' }, 503)
  }

  const [userRow] = await db.select().from(users).where(eq(users.id, sessionUser.id)).limit(1)
  if (!userRow) {
    return c.json({ error: 'Account not found' }, 404)
  }

  const workos = getWorkOS()
  const { currentPassword, newPassword } = parsed.data

  // Verify current password when the account already exists in WorkOS
  if (isRealWorkosUserId(userRow.workosId)) {
    try {
      await workos.userManagement.authenticateWithPassword({
        clientId: env.workosClientId,
        email: userRow.email,
        password: currentPassword,
      })
    } catch {
      return c.json({ error: 'Your current password is incorrect.' }, 400)
    }

    try {
      await workos.userManagement.updateUser({
        userId: userRow.workosId,
        password: newPassword,
      })
    } catch (err) {
      return c.json(
        { error: extractWorkosErrorMessage(err, 'Unable to update password.') },
        400,
      )
    }
  } else {
    // Legacy dev account setting its first real password — link/create in WorkOS
    try {
      const { firstName, lastName } = splitFullName(userRow.fullName)
      const existingList = await workos.userManagement.listUsers({ email: userRow.email })
      const found = existingList.data[0]
      let workosId: string
      if (found) {
        const updated = await workos.userManagement.updateUser({
          userId: found.id,
          firstName,
          lastName,
          password: newPassword,
          emailVerified: true,
        })
        workosId = updated.id
      } else {
        const created = await workos.userManagement.createUser({
          email: userRow.email,
          password: newPassword,
          firstName,
          lastName,
          emailVerified: true,
        })
        workosId = created.id
      }
      await db
        .update(users)
        .set({ workosId, updatedAt: new Date() })
        .where(eq(users.id, userRow.id))
    } catch (err) {
      return c.json(
        { error: extractWorkosErrorMessage(err, 'Unable to set password.') },
        400,
      )
    }
  }

  await recordAuditLog({
    actorId: sessionUser.id,
    actorRole: sessionUser.role,
    action: 'identity.password_changed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: sessionUser.id,
  })

  return c.json({ ok: true })
})
