import crypto from 'node:crypto'
import { type Context, Hono } from 'hono'
import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { schools, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordLoginEvent } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import { resolveAvatarUrl, resolveUserScopeLabels } from '../lib/profile.ts'
import { getClientIp } from '../lib/request.ts'
import {
  clearSessionCookie,
  getSessionUser,
  isAdminConsoleRole,
  isPortalRole,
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

type AuthScope = 'admin' | 'portal'

function isRoleAllowedInScope(role: typeof users.$inferSelect.role, scope: AuthScope): boolean {
  return scope === 'admin' ? isAdminConsoleRole(role) : isPortalRole(role)
}

function getScopeRejectionMessage(scope: AuthScope): string {
  return scope === 'admin'
    ? 'Only administrators can sign in to the Admin Console.'
    : 'Administrator accounts sign in through the Admin Console.'
}

function getUnprovisionedMessage(scope: AuthScope): string {
  return scope === 'admin'
    ? 'Your account does not have Admin Console access yet. Ask an administrator to add your account.'
    : 'Your educator or coordinator account is not provisioned yet. Ask your STCCI administrator to add your account.'
}

async function formatSessionUserResponse(userRow: {
  id: string
  fullName: string
  email: string
  role: typeof users.$inferSelect.role
  districtId: string | null
  schoolId: string | null
  avatarMediaAssetId: string | null
}) {
  const [avatarUrl, scopeLabels] = await Promise.all([
    resolveAvatarUrl(userRow.avatarMediaAssetId),
    resolveUserScopeLabels(userRow.districtId, userRow.schoolId),
  ])

  return {
    id: userRow.id,
    name: userRow.fullName,
    email: userRow.email,
    role: userRow.role,
    districtId: userRow.districtId,
    districtName: scopeLabels.districtName,
    districtShortName: scopeLabels.districtShortName,
    schoolId: userRow.schoolId,
    schoolName: scopeLabels.schoolName,
    schoolCommunity: scopeLabels.schoolCommunity,
    avatarUrl,
  }
}

async function handleGetMe(c: Context, scope: AuthScope) {
  const user = await getSessionUser(c)
  if (!user || !isRoleAllowedInScope(user.role, scope)) {
    return c.json({ success: false }, 200)
  }

  const formatted = await formatSessionUserResponse({
    id: user.id,
    fullName: user.name,
    email: user.email,
    role: user.role,
    districtId: user.districtId,
    schoolId: user.schoolId,
    avatarMediaAssetId: user.avatarMediaAssetId,
  })

  return c.json({ success: true, user: formatted })
}

async function handlePasswordLogin(c: Context, scope: AuthScope) {
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Valid email address and password are required.' }, 400)
  }

  const { email, password } = parsed.data
  const ip = getClientIp(c)
  const userAgent = c.req.header('user-agent') ?? undefined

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
        return c.json({ error: getUnprovisionedMessage(scope) }, 403)
      }

      if (!userRow.isActive) {
        return c.json({ error: 'This account has been deactivated.' }, 403)
      }

      if (!isRoleAllowedInScope(userRow.role, scope)) {
        return c.json({ error: getScopeRejectionMessage(scope) }, 403)
      }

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

      return c.json({
        success: true,
        user: await formatSessionUserResponse(userRow),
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

  let [userRow] = await db.select().from(users).where(eq(users.email, email)).limit(1)

  if (!userRow) {
    const derivedName =
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 70) || (scope === 'admin' ? 'BrightStart Admin' : 'BrightStart Educator')

    const workosId = `user_dev_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 24)}`

    if (scope === 'admin') {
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
    } else {
      const [firstSchool] = await db
        .select({ id: schools.id, districtId: schools.districtId })
        .from(schools)
        .orderBy(asc(schools.sortOrder))
        .limit(1)
      if (!firstSchool) {
        return c.json({ error: 'No partner school is available for dev sign-in.' }, 503)
      }
      const [created] = await db
        .insert(users)
        .values({
          workosId,
          email,
          fullName: derivedName,
          role: 'teacher',
          districtId: firstSchool.districtId,
          schoolId: firstSchool.id,
          isActive: true,
        })
        .returning()
      userRow = created
    }
  }

  if (!userRow.isActive) {
    return c.json({ error: 'This account has been deactivated.' }, 403)
  }

  if (!isRoleAllowedInScope(userRow.role, scope)) {
    return c.json({ error: getScopeRejectionMessage(scope) }, 403)
  }

  setSessionCookie(c, userRow.id)
  await recordLoginEvent({
    userId: userRow.id,
    districtId: userRow.districtId,
    role: userRow.role,
    ipAddress: ip,
  })

  return c.json({
    success: true,
    user: await formatSessionUserResponse(userRow),
  })
}

async function handleForgotPassword(c: Context) {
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
}

// — Admin Console auth endpoints —
authRoutes.get('/admin/me', (c) => handleGetMe(c, 'admin'))
authRoutes.post('/admin/login', (c) => handlePasswordLogin(c, 'admin'))
authRoutes.post('/admin/forgot-password', handleForgotPassword)
authRoutes.post('/admin/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})

// — Non-Admin Portal auth endpoints —
authRoutes.get('/portal/me', (c) => handleGetMe(c, 'portal'))
authRoutes.post('/portal/login', (c) => handlePasswordLogin(c, 'portal'))
authRoutes.post('/portal/forgot-password', handleForgotPassword)
authRoutes.post('/portal/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ success: true })
})
