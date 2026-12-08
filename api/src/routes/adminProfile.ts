import { Hono } from 'hono'
import { z } from 'zod'
import {
  buildUserProfilePayload,
  changeUserPasswordRecord,
  extractPgCode,
  updateUserProfileRecord,
} from '../lib/profile.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'

export const adminProfileRoutes = new Hono<{ Variables: AuthVariables }>()

adminProfileRoutes.use('/admin/profile', requireAdmin)
adminProfileRoutes.use('/admin/profile/*', requireAdmin)

export const updateProfileSchema = z.object({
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

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(200),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'New password must be 128 characters or fewer'),
})

adminProfileRoutes.get('/admin/profile', async (c) => {
  const sessionUser = c.get('user')
  const profile = await buildUserProfilePayload(sessionUser.id)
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

  try {
    const profile = await updateUserProfileRecord({
      userId: sessionUser.id,
      actorRole: sessionUser.role,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
    })
    return c.json({ ok: true, profile })
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'This phone number is already linked to another account.' }, 409)
    }
    throw err
  }
})

adminProfileRoutes.post('/admin/profile/password', async (c) => {
  const sessionUser = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = changePasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input.' }, 400)
  }

  const result = await changeUserPasswordRecord({
    userId: sessionUser.id,
    actorRole: sessionUser.role,
    currentPassword: parsed.data.currentPassword,
    newPassword: parsed.data.newPassword,
  })
  if (!result.ok) {
    return c.json({ error: result.error }, result.status)
  }
  return c.json({ ok: true })
})
