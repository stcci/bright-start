import crypto from 'node:crypto'
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { profileMedia, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordLoginEvent } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import { getClientIp } from '../lib/request.ts'
import { getSignedProfileObjectUrl } from '../lib/s3.ts'
import {
  clearSessionCookie,
  getSessionUser,
  isAdminConsoleRole,
  setSessionCookie,
} from '../lib/session.ts'
import {
  extractWorkosSessionId,
  getWorkOS,
  isWorkOSConfigured,
} from '../lib/workos.ts'

export const authRoutes = new Hono()

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
})

async function resolveAvatarUrl(avatarMediaAssetId: string | null): Promise<string | null> {
  if (!avatarMediaAssetId) return null
  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, avatarMediaAssetId))
    .limit(1)
  if (!asset || asset.status !== 'ready') return null
  return getSignedProfileObjectUrl(asset.objectKey).catch(() => null)
}

authRoutes.get('/admin/me', async (c) => {
  const user = await getSessionUser(c)
  if (!user) {
    return c.json({ success: false }, 200)
  }

  const avatarUrl = await resolveAvatarUrl(user.avatarMediaAssetId)

  return c.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl,
    },
  })
})

authRoutes.post('/admin/login', async (c) => {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Valid email address and password are required.' }, 400)
  }

  const { email, password } = parsed.data
  const ip = getClientIp(c)
  const userAgent = c.req.header('user-agent') ?? undefined

  // Primary path: authenticate email + password directly through WorkOS User Management
  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      const authResult = await workos.userManagement.authenticateWithPassword({
        clientId: env.workosClientId,
        email,
        password,
        ipAddress: ip ?? undefined,
        userAgent,
      })

      const workosUser = authResult.user
      const workosSessionId = extractWorkosSessionId(authResult.accessToken)
      const normalizedEmail = workosUser.email.toLowerCase().trim()

      let [userRow] = await db
        .select()
        .from(users)
        .where(eq(users.workosId, workosUser.id))
        .limit(1)

      if (!userRow) {
        ;[userRow] = await db
          .select()
          .from(users)
          .where(eq(users.email, normalizedEmail))
          .limit(1)
      }

      if (!userRow) {
        return c.json(
          {
            error:
              'Your account does not have Admin Console access yet. Ask an administrator to add your account.',
          },
          403,
        )
      }

      if (!userRow.isActive) {
        return c.json({ error: 'This account has been deactivated.' }, 403)
      }

      if (!isAdminConsoleRole(userRow.role)) {
        return c.json(
          { error: 'Only administrators can sign in to the Admin Console.' },
          403,
        )
      }

      // Keep workos_id and email synced if the row was previously provisioned locally
      if (userRow.workosId !== workosUser.id || userRow.email !== normalizedEmail) {
        const [updated] = await db
          .update(users)
          .set({
            workosId: workosUser.id,
            email: normalizedEmail,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userRow.id))
          .returning()
        if (updated) userRow = updated
      }

      setSessionCookie(c, userRow.id, workosSessionId)
      await recordLoginEvent({
        userId: userRow.id,
        districtId: userRow.districtId,
        role: userRow.role,
        ipAddress: ip,
      })

      const avatarUrl = await resolveAvatarUrl(userRow.avatarMediaAssetId)
      return c.json({
        success: true,
        user: {
          id: userRow.id,
          name: userRow.fullName,
          email: userRow.email,
          role: userRow.role,
          avatarUrl,
        },
      })
    } catch (err) {
      console.warn('[WorkOS password auth failed]', err instanceof Error ? err.message : err)
      return c.json({ error: 'Invalid email address or password.' }, 401)
    }
  }

  // Fallback for offline local development when WorkOS keys are not set in .env
  if (!env.allowDevAuth) {
    return c.json({ error: 'Authentication service is not configured.' }, 503)
  }

  let [userRow] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (!userRow) {
    const derivedName =
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 70) || 'BrightStart Admin'

    const workosId = `user_dev_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 24)}`

    const [created] = await db
      .insert(users)
      .values({
        workosId,
        email,
        fullName: derivedName,
        role: 'admin',
        isActive: true,
      })
      .returning()
    userRow = created
  }

  if (!userRow.isActive) {
    return c.json({ error: 'This account has been deactivated.' }, 403)
  }

  if (!isAdminConsoleRole(userRow.role)) {
    return c.json({ error: 'Only administrators can sign in to the Admin Console.' }, 403)
  }

  setSessionCookie(c, userRow.id)
  await recordLoginEvent({
    userId: userRow.id,
    districtId: userRow.districtId,
    role: userRow.role,
    ipAddress: ip,
  })

  const avatarUrl = await resolveAvatarUrl(userRow.avatarMediaAssetId)
  return c.json({
    success: true,
    user: {
      id: userRow.id,
      name: userRow.fullName,
      email: userRow.email,
      role: userRow.role,
      avatarUrl,
    },
  })
})

authRoutes.post('/admin/forgot-password', async (c) => {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = forgotPasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Please enter a valid email address.' }, 400)
  }

  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      await workos.userManagement.createPasswordReset({ email: parsed.data.email })
    } catch {
      // Never disclose whether an email address exists
    }
  }

  return c.json({ success: true })
})

authRoutes.post('/admin/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})
