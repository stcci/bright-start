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
  getWorkosSessionId,
  setSessionCookie,
} from '../lib/session.ts'
import { buildWorkosLogoutUrl } from './workosAuth.ts'

export const authRoutes = new Hono()

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
})

authRoutes.get('/admin/me', async (c) => {
  const user = await getSessionUser(c)
  if (!user) {
    return c.json({ success: false }, 200)
  }

  let avatarUrl: string | null = null
  if (user.avatarMediaAssetId) {
    const [asset] = await db
      .select()
      .from(profileMedia)
      .where(eq(profileMedia.id, user.avatarMediaAssetId))
      .limit(1)
    if (asset && asset.status === 'ready') {
      avatarUrl = await getSignedProfileObjectUrl(asset.objectKey).catch(() => null)
    }
  }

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
  if (!env.allowDevAuth) {
    return c.json(
      { error: 'Password login disabled; authenticate through WorkOS AuthKit.' },
      501,
    )
  }

  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: 'Valid email and password are required' }, 400)
  }

  const { email } = parsed.data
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
    return c.json({ error: 'Account is deactivated' }, 403)
  }

  setSessionCookie(c, userRow.id)
  const ip = getClientIp(c)
  await recordLoginEvent({
    userId: userRow.id,
    districtId: userRow.districtId,
    role: userRow.role,
    ipAddress: ip,
  })

  return c.json({
    success: true,
    user: {
      id: userRow.id,
      name: userRow.fullName,
      email: userRow.email,
      role: userRow.role,
    },
  })
})

authRoutes.post('/admin/logout', (c) => {
  const workosSessionId = getWorkosSessionId(c)
  clearSessionCookie(c)
  const logoutUrl = buildWorkosLogoutUrl(workosSessionId)
  return c.json({ success: true, logoutUrl })
})
