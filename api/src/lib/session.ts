import crypto from 'node:crypto'
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { eq } from 'drizzle-orm'
import { users } from '@brightstart/db'
import { env } from '../env.ts'
import { db, ensureArchiveSchema } from './db.ts'

export const SESSION_COOKIE_NAME = 'bs_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

export type UserRole = typeof users.$inferSelect.role

export interface SessionUser {
  id: string
  name: string
  email: string
  role: UserRole
  districtId: string | null
  schoolId: string | null
  avatarMediaAssetId: string | null
}

interface TokenPayload {
  uid: string
  exp: number
  wsid?: string
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', env.sessionSecret)
    .update(payloadB64)
    .digest('base64url')
}

export function createSessionToken(userId: string, workosSessionId?: string): string {
  const payload: TokenPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    ...(workosSessionId ? { wsid: workosSessionId } : {}),
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = signPayload(payloadB64)
  return `${payloadB64}.${sig}`
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payloadB64, sig] = parts
  if (!payloadB64 || !sig) return null

  const expected = signPayload(payloadB64)
  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expected, 'utf8')
  if (sigBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as TokenPayload
    if (!parsed.uid || typeof parsed.exp !== 'number') return null
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null
    return parsed
  } catch {
    return null
  }
}

export function setSessionCookie(c: Context, userId: string, workosSessionId?: string): void {
  setCookie(c, SESSION_COOKIE_NAME, createSessionToken(userId, workosSessionId), {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
    secure: env.nodeEnv === 'production',
  })
}

export function getWorkosSessionId(c: Context): string | null {
  const raw = getCookie(c, SESSION_COOKIE_NAME)
  if (!raw) return null
  const payload = verifySessionToken(raw)
  return payload?.wsid ?? null
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' })
}

export async function getSessionUser(c: Context): Promise<SessionUser | null> {
  const raw = getCookie(c, SESSION_COOKIE_NAME)
  if (!raw) return null
  const payload = verifySessionToken(raw)
  if (!payload) return null

  await ensureArchiveSchema()

  const [row] = await db
    .select({
      id: users.id,
      name: users.fullName,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      archivedAt: users.archivedAt,
      districtId: users.districtId,
      schoolId: users.schoolId,
      avatarMediaAssetId: users.avatarMediaAssetId,
    })
    .from(users)
    .where(eq(users.id, payload.uid))
    .limit(1)

  if (!row || !row.isActive || row.archivedAt !== null) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    districtId: row.districtId,
    schoolId: row.schoolId,
    avatarMediaAssetId: row.avatarMediaAssetId,
  }
}

const ADMIN_CONSOLE_ROLES = new Set<UserRole>(['admin'])
const PORTAL_ROLES = new Set<UserRole>([
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
])

export function isAdminConsoleRole(role: UserRole): boolean {
  return ADMIN_CONSOLE_ROLES.has(role)
}

export function isPortalRole(role: UserRole): boolean {
  return PORTAL_ROLES.has(role)
}

export type AuthVariables = {
  user: SessionUser
}

export const requireAdmin: MiddlewareHandler<{ Variables: AuthVariables }> = async (
  c,
  next,
) => {
  const user = await getSessionUser(c)
  if (!user) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  if (!isAdminConsoleRole(user.role)) {
    return c.json({ error: 'Forbidden' }, 403)
  }
  c.set('user', user)
  await next()
}

export const requirePortalUser: MiddlewareHandler<{ Variables: AuthVariables }> = async (
  c,
  next,
) => {
  const user = await getSessionUser(c)
  if (!user) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  if (!isPortalRole(user.role)) {
    return c.json({ error: 'Forbidden' }, 403)
  }
  c.set('user', user)
  await next()
}
