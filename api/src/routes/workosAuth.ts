import crypto from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { WorkOS } from '@workos-inc/node'
import { eq } from 'drizzle-orm'
import { users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordLoginEvent } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import { getClientIp } from '../lib/request.ts'
import { isAdminConsoleRole, setSessionCookie } from '../lib/session.ts'

const WORKOS_STATE_COOKIE = 'bs_workos_state'
const WORKOS_STATE_TTL_SECONDS = 60 * 10

function isWorkOSConfigured(): boolean {
  return Boolean(env.workosApiKey && env.workosClientId)
}

// Lazily construct the WorkOS client only when credentials are configured.
// In local dev (allowDevAuth=true) credentials may be empty — no network calls happen.
function getWorkOS(): WorkOS {
  if (!isWorkOSConfigured()) {
    throw new Error(
      'WorkOS credentials are not configured. Set WORKOS_API_KEY and WORKOS_CLIENT_ID.',
    )
  }
  return new WorkOS(env.workosApiKey)
}

function redirectToLoginError(code: string): string {
  return `${env.adminAppUrl}/login?error=${encodeURIComponent(code)}`
}

function extractWorkosSessionId(accessToken: string | undefined): string | undefined {
  if (!accessToken) return undefined
  const parts = accessToken.split('.')
  if (parts.length < 2 || !parts[1]) return undefined
  try {
    const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      sid?: unknown
    }
    return typeof decoded.sid === 'string' && decoded.sid ? decoded.sid : undefined
  } catch {
    return undefined
  }
}

export function buildWorkosLogoutUrl(sessionId: string | null): string | null {
  if (!sessionId || !isWorkOSConfigured()) return null
  try {
    const workos = getWorkOS()
    return workos.userManagement.getLogoutUrl({
      sessionId,
      returnTo: `${env.adminAppUrl}/login`,
    })
  } catch {
    return null
  }
}

export const workosAuthRoutes = new Hono()

/**
 * GET /api/admin/auth/config
 * Public auth discovery for the Admin login screen so it knows whether
 * WorkOS AuthKit and/or local dev password login are enabled.
 */
workosAuthRoutes.get('/admin/auth/config', (c) => {
  return c.json({
    workosEnabled: isWorkOSConfigured(),
    devAuthEnabled: env.allowDevAuth,
  })
})

/**
 * GET /api/admin/auth/workos
 * Start the WorkOS AuthKit OAuth 2.0 Authorization Code flow.
 */
workosAuthRoutes.get('/admin/auth/workos', (c) => {
  if (!isWorkOSConfigured()) {
    return c.redirect(redirectToLoginError('workos_not_configured'))
  }

  const state = crypto.randomBytes(32).toString('base64url')
  setCookie(c, WORKOS_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: WORKOS_STATE_TTL_SECONDS,
    secure: env.nodeEnv === 'production',
  })

  const workos = getWorkOS()
  const authUrl = workos.userManagement.getAuthorizationUrl({
    provider: 'authkit',
    clientId: env.workosClientId,
    redirectUri: env.workosRedirectUri,
    state,
    screenHint: 'sign-in',
  })

  return c.redirect(authUrl)
})

/**
 * GET /api/admin/auth/workos/callback
 * Exchange the authorization code for a WorkOS user profile, sync identity.users,
 * establish the bs_session cookie, and redirect into the Admin console.
 */
workosAuthRoutes.get('/admin/auth/workos/callback', async (c) => {
  const expectedState = getCookie(c, WORKOS_STATE_COOKIE)
  deleteCookie(c, WORKOS_STATE_COOKIE, { path: '/' })

  const code = c.req.query('code')
  const state = c.req.query('state')
  const error = c.req.query('error')

  if (error) {
    return c.redirect(redirectToLoginError('auth_cancelled'))
  }

  if (!code || !state || !expectedState) {
    return c.redirect(redirectToLoginError('invalid_state'))
  }

  const stateBuf = Buffer.from(state, 'utf8')
  const expectedBuf = Buffer.from(expectedState, 'utf8')
  if (
    stateBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(stateBuf, expectedBuf)
  ) {
    return c.redirect(redirectToLoginError('invalid_state'))
  }

  if (!isWorkOSConfigured()) {
    return c.redirect(redirectToLoginError('workos_not_configured'))
  }

  try {
    const workos = getWorkOS()
    const ip = getClientIp(c)
    const userAgent = c.req.header('user-agent') ?? undefined

    const { user: workosUser, accessToken } = await workos.userManagement.authenticateWithCode({
      clientId: env.workosClientId,
      code,
      ipAddress: ip ?? undefined,
      userAgent,
    })

    const workosSessionId = extractWorkosSessionId(accessToken)

    const workosId = workosUser.id
    const email = workosUser.email.toLowerCase().trim()
    const fullName =
      [workosUser.firstName, workosUser.lastName]
        .filter(Boolean)
        .join(' ')
        .trim()
        .slice(0, 70) ||
      email.split('@')[0]?.slice(0, 70) ||
      'BrightStart Admin'

    // Match by workos_id first, then fall back to email so pre-provisioned or dev-seeded
    // admin records seamlessly link to their real WorkOS identity.
    let [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.workosId, workosId))
      .limit(1)

    if (!userRow) {
      ;[userRow] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1)
    }

    if (userRow) {
      const [updated] = await db
        .update(users)
        .set({
          workosId,
          email,
          fullName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userRow.id))
        .returning()
      if (updated) {
        userRow = updated
      }
    } else {
      const [created] = await db
        .insert(users)
        .values({
          workosId,
          email,
          fullName,
          role: 'admin',
          isActive: true,
        })
        .returning()
      userRow = created
    }

    if (!userRow) {
      throw new Error('Failed to sync WorkOS user record')
    }

    if (!userRow.isActive) {
      return c.redirect(redirectToLoginError('account_deactivated'))
    }

    if (!isAdminConsoleRole(userRow.role)) {
      return c.redirect(redirectToLoginError('unauthorized_role'))
    }

    setSessionCookie(c, userRow.id, workosSessionId)

    await recordLoginEvent({
      userId: userRow.id,
      districtId: userRow.districtId,
      role: userRow.role,
      ipAddress: ip ?? null,
    })

    return c.redirect(`${env.adminAppUrl}/gallery`)
  } catch (err) {
    console.error('[WorkOS callback error]', err)
    return c.redirect(redirectToLoginError('auth_failed'))
  }
})
