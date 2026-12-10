import crypto from 'node:crypto'
import { Hono } from 'hono'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { districts, schools, userInvitations, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from '../lib/audit.ts'
import { db, ensureArchiveSchema } from '../lib/db.ts'
import { sendInvitationEmail } from '../lib/email.ts'
import { requireAdmin, type AuthVariables, type UserRole } from '../lib/session.ts'
import {
  extractWorkosErrorMessage,
  getWorkOS,
  isWorkOSConfigured,
  splitFullName,
} from '../lib/workos.ts'

export const invitationRoutes = new Hono<{ Variables: AuthVariables }>()

const INVITE_TTL_MS = 72 * 60 * 60 * 1000 // 72 hours

const USER_ROLES = [
  'admin',
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
] as const

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  regional_director: 'Regional Director',
  district_director: 'District Director',
  siso: 'SISO',
  stem_coordinator: 'STEM Coordinator',
  headteacher: 'Headteacher',
  teacher: 'Teacher',
}

const REGIONAL_ROLES = new Set<UserRole>(['admin', 'regional_director'])
const DISTRICT_ROLES = new Set<UserRole>([
  'district_director',
  'siso',
  'stem_coordinator',
])
const SCHOOL_ROLES = new Set<UserRole>(['headteacher', 'teacher'])

const createInvitationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(70),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9][0-9]{1,14}$/, 'Phone must use international E.164 format (e.g. +233244123456)')
    .nullable()
    .optional()
    .or(z.literal('')),
  role: z.enum(USER_ROLES),
  districtId: z.string().uuid().nullable().optional(),
  schoolId: z.string().uuid().nullable().optional(),
})

const acceptInvitationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(70),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(200)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/\d/, 'Password must contain a number'),
})

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function generateToken(): string {
  return crypto.randomBytes(32).toString('base64url')
}

function getTargetPortal(role: UserRole): 'admin' | 'portal' {
  return role === 'admin' ? 'admin' : 'portal'
}

function buildInviteUrl(role: UserRole, rawToken: string): string {
  const base = (role === 'admin' ? env.adminAppUrl : env.portalAppUrl).replace(/\/+$/, '')
  return `${base}/invite/${encodeURIComponent(rawToken)}`
}

async function resolveRoleScope(
  role: UserRole,
  districtId: string | null | undefined,
  schoolId: string | null | undefined,
): Promise<
  | {
      ok: true
      districtId: string | null
      schoolId: string | null
      assignmentLabel: string
    }
  | { ok: false; error: string }
> {
  if (REGIONAL_ROLES.has(role)) {
    return {
      ok: true,
      districtId: null,
      schoolId: null,
      assignmentLabel: 'Western Region',
    }
  }

  if (DISTRICT_ROLES.has(role)) {
    if (!districtId) {
      return { ok: false, error: 'A district must be selected for this role.' }
    }
    const [district] = await db
      .select({ id: districts.id, name: districts.name, shortName: districts.shortName })
      .from(districts)
      .where(eq(districts.id, districtId))
      .limit(1)
    if (!district) return { ok: false, error: 'Selected district was not found.' }
    return {
      ok: true,
      districtId: district.id,
      schoolId: null,
      assignmentLabel: `${district.name} (${district.shortName})`,
    }
  }

  if (SCHOOL_ROLES.has(role)) {
    if (!schoolId) {
      return { ok: false, error: 'A partner school must be selected for this role.' }
    }
    const [school] = await db
      .select({
        id: schools.id,
        name: schools.name,
        districtId: schools.districtId,
      })
      .from(schools)
      .where(eq(schools.id, schoolId))
      .limit(1)
    if (!school) return { ok: false, error: 'Selected partner school was not found.' }
    const [district] = await db
      .select({ shortName: districts.shortName })
      .from(districts)
      .where(eq(districts.id, school.districtId))
      .limit(1)
    return {
      ok: true,
      districtId: school.districtId,
      schoolId: school.id,
      assignmentLabel: district ? `${school.name} (${district.shortName})` : school.name,
    }
  }

  return { ok: false, error: 'Unsupported role.' }
}

async function listPendingInvitations() {
  const [inviteRows, districtRows, schoolRows, inviterRows] = await Promise.all([
    db
      .select()
      .from(userInvitations)
      .where(and(isNull(userInvitations.acceptedAt), isNull(userInvitations.revokedAt)))
      .orderBy(desc(userInvitations.createdAt)),
    db.select({ id: districts.id, shortName: districts.shortName, name: districts.name }).from(districts),
    db.select({ id: schools.id, name: schools.name }).from(schools),
    db.select({ id: users.id, fullName: users.fullName }).from(users),
  ])

  const districtById = new Map(districtRows.map((d) => [d.id, d]))
  const schoolById = new Map(schoolRows.map((s) => [s.id, s]))
  const inviterById = new Map(inviterRows.map((u) => [u.id, u.fullName]))
  const nowMs = Date.now()

  return inviteRows.map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    phone: row.phone,
    role: row.role,
    districtId: row.districtId,
    districtName: row.districtId ? (districtById.get(row.districtId)?.shortName ?? null) : null,
    schoolId: row.schoolId,
    schoolName: row.schoolId ? (schoolById.get(row.schoolId)?.name ?? null) : null,
    invitedByName: row.invitedByUserId
      ? (inviterById.get(row.invitedByUserId) ?? 'Administrator')
      : 'Administrator',
    expiresAt: row.expiresAt.toISOString(),
    lastSentAt: row.lastSentAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    isExpired: row.expiresAt.getTime() <= nowMs,
  }))
}

// — Admin Invitation Endpoints —
invitationRoutes.use('/admin/invitations', requireAdmin)
invitationRoutes.use('/admin/invitations/*', requireAdmin)

invitationRoutes.get('/admin/invitations', async (c) => {
  const invitations = await listPendingInvitations()
  return c.json({ invitations })
})

invitationRoutes.post('/admin/invitations', async (c) => {
  const actor = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = createInvitationSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid invitation details.' }, 400)
  }

  const data = parsed.data
  const scope = await resolveRoleScope(data.role, data.districtId, data.schoolId)
  if (!scope.ok) {
    return c.json({ error: scope.error }, 400)
  }

  await ensureArchiveSchema()

  const [existingUser] = await db
    .select({ id: users.id, archivedAt: users.archivedAt })
    .from(users)
    .where(eq(users.email, data.email))
    .limit(1)
  if (existingUser) {
    return c.json(
      {
        error: existingUser.archivedAt
          ? 'An archived user account with this email already exists. Restore it from Users & Roles -> Archived or delete it permanently first.'
          : 'A user account with this email address already exists.',
      },
      409,
    )
  }

  const [existingInvite] = await db
    .select()
    .from(userInvitations)
    .where(
      and(
        eq(userInvitations.email, data.email),
        isNull(userInvitations.acceptedAt),
        isNull(userInvitations.revokedAt),
      ),
    )
    .limit(1)

  if (existingInvite) {
    if (existingInvite.expiresAt.getTime() > Date.now()) {
      return c.json(
        { error: 'An active invitation already exists for this email. Resend or revoke it instead.' },
        409,
      )
    }
    // Automatically retire expired invitation so a fresh one can be issued
    await db
      .update(userInvitations)
      .set({ revokedAt: new Date() })
      .where(eq(userInvitations.id, existingInvite.id))
  }

  const rawToken = generateToken()
  const tokenHash = hashToken(rawToken)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS)
  const targetPortal = getTargetPortal(data.role)
  const inviteUrl = buildInviteUrl(data.role, rawToken)

  let deliveryResult: { delivery: 'resend' | 'dev_preview'; messageId: string | null }
  try {
    deliveryResult = await sendInvitationEmail({
      toEmail: data.email,
      fullName: data.fullName,
      roleLabel: ROLE_LABELS[data.role],
      assignmentLabel: scope.assignmentLabel,
      inviteUrl,
      expiresAtIso: expiresAt.toISOString(),
      invitedByName: actor.name,
      targetPortal,
    })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Unable to send invitation email.' },
      502,
    )
  }

  const [created] = await db
    .insert(userInvitations)
    .values({
      email: data.email,
      fullName: data.fullName,
      phone: data.phone?.trim() || null,
      role: data.role,
      districtId: scope.districtId,
      schoolId: scope.schoolId,
      tokenHash,
      invitedByUserId: actor.id,
      expiresAt,
      lastSentAt: now,
    })
    .returning()

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'identity.invitation_created',
    entitySchema: 'identity',
    entityTable: 'user_invitations',
    entityId: created.id,
    metadata: {
      email: created.email,
      role: created.role,
      delivery: deliveryResult.delivery,
    },
  })

  const invitations = await listPendingInvitations()
  return c.json(
    {
      ok: true,
      id: created.id,
      delivery: deliveryResult.delivery,
      inviteUrl: deliveryResult.delivery === 'dev_preview' ? inviteUrl : undefined,
      invitations,
    },
    201,
  )
})

invitationRoutes.post('/admin/invitations/:id/resend', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')

  const [existing] = await db
    .select()
    .from(userInvitations)
    .where(
      and(
        eq(userInvitations.id, id),
        isNull(userInvitations.acceptedAt),
        isNull(userInvitations.revokedAt),
      ),
    )
    .limit(1)

  if (!existing) {
    return c.json({ error: 'Pending invitation not found.' }, 404)
  }

  const scope = await resolveRoleScope(existing.role, existing.districtId, existing.schoolId)
  if (!scope.ok) {
    return c.json({ error: scope.error }, 400)
  }

  const rawToken = generateToken()
  const tokenHash = hashToken(rawToken)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS)
  const targetPortal = getTargetPortal(existing.role)
  const inviteUrl = buildInviteUrl(existing.role, rawToken)

  let deliveryResult: { delivery: 'resend' | 'dev_preview'; messageId: string | null }
  try {
    deliveryResult = await sendInvitationEmail({
      toEmail: existing.email,
      fullName: existing.fullName,
      roleLabel: ROLE_LABELS[existing.role],
      assignmentLabel: scope.assignmentLabel,
      inviteUrl,
      expiresAtIso: expiresAt.toISOString(),
      invitedByName: actor.name,
      targetPortal,
    })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Unable to resend invitation email.' },
      502,
    )
  }

  await db
    .update(userInvitations)
    .set({
      tokenHash,
      expiresAt,
      lastSentAt: now,
    })
    .where(eq(userInvitations.id, existing.id))

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'identity.invitation_resent',
    entitySchema: 'identity',
    entityTable: 'user_invitations',
    entityId: existing.id,
    metadata: {
      email: existing.email,
      delivery: deliveryResult.delivery,
    },
  })

  const invitations = await listPendingInvitations()
  return c.json({
    ok: true,
    delivery: deliveryResult.delivery,
    inviteUrl: deliveryResult.delivery === 'dev_preview' ? inviteUrl : undefined,
    invitations,
  })
})

invitationRoutes.delete('/admin/invitations/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')

  const [revoked] = await db
    .update(userInvitations)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(userInvitations.id, id),
        isNull(userInvitations.acceptedAt),
        isNull(userInvitations.revokedAt),
      ),
    )
    .returning()

  if (!revoked) {
    return c.json({ error: 'Pending invitation not found.' }, 404)
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'identity.invitation_revoked',
    entitySchema: 'identity',
    entityTable: 'user_invitations',
    entityId: revoked.id,
    metadata: { email: revoked.email, role: revoked.role },
  })

  const invitations = await listPendingInvitations()
  return c.json({ ok: true, invitations })
})

// — Public Invitation Inspection & Acceptance Endpoints —

invitationRoutes.get('/invitations/:token', async (c) => {
  const rawToken = c.req.param('token')
  if (!rawToken || rawToken.length < 16) {
    return c.json({ error: 'This invitation link is invalid.', errorCode: 'invitation_invalid' }, 404)
  }

  const [invite] = await db
    .select()
    .from(userInvitations)
    .where(eq(userInvitations.tokenHash, hashToken(rawToken)))
    .limit(1)

  if (!invite) {
    return c.json({ error: 'This invitation link is invalid.', errorCode: 'invitation_invalid' }, 404)
  }
  if (invite.revokedAt) {
    return c.json(
      { error: 'This invitation has been revoked by an administrator.', errorCode: 'invitation_revoked' },
      410,
    )
  }
  if (invite.acceptedAt) {
    return c.json(
      { error: 'This invitation has already been used.', errorCode: 'invitation_already_used' },
      410,
    )
  }
  if (invite.expiresAt.getTime() <= Date.now()) {
    return c.json(
      { error: 'This invitation has expired. Ask an administrator to send a new one.', errorCode: 'invitation_expired' },
      410,
    )
  }

  const [districtRow, schoolRow] = await Promise.all([
    invite.districtId
      ? db
          .select({ name: districts.name, shortName: districts.shortName })
          .from(districts)
          .where(eq(districts.id, invite.districtId))
          .limit(1)
      : Promise.resolve([]),
    invite.schoolId
      ? db
          .select({ name: schools.name })
          .from(schools)
          .where(eq(schools.id, invite.schoolId))
          .limit(1)
      : Promise.resolve([]),
  ])

  return c.json({
    ok: true,
    invitation: {
      email: invite.email,
      fullName: invite.fullName,
      role: invite.role,
      roleLabel: ROLE_LABELS[invite.role],
      targetPortal: getTargetPortal(invite.role),
      districtName: districtRow[0]?.name ?? null,
      districtShortName: districtRow[0]?.shortName ?? null,
      schoolName: schoolRow[0]?.name ?? null,
      expiresAt: invite.expiresAt.toISOString(),
    },
  })
})

invitationRoutes.post('/invitations/:token/accept', async (c) => {
  const rawToken = c.req.param('token')
  if (!rawToken || rawToken.length < 16) {
    return c.json({ error: 'This invitation link is invalid.', errorCode: 'invitation_invalid' }, 404)
  }

  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = acceptInvitationSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid account details.', errorCode: 'validation_failed' },
      400,
    )
  }

  const [invite] = await db
    .select()
    .from(userInvitations)
    .where(eq(userInvitations.tokenHash, hashToken(rawToken)))
    .limit(1)

  if (!invite) {
    return c.json({ error: 'This invitation link is invalid.', errorCode: 'invitation_invalid' }, 404)
  }
  if (invite.revokedAt) {
    return c.json(
      { error: 'This invitation has been revoked by an administrator.', errorCode: 'invitation_revoked' },
      410,
    )
  }
  if (invite.acceptedAt) {
    return c.json(
      { error: 'This invitation has already been used.', errorCode: 'invitation_already_used' },
      410,
    )
  }
  if (invite.expiresAt.getTime() <= Date.now()) {
    return c.json(
      { error: 'This invitation has expired. Ask an administrator to send a new one.', errorCode: 'invitation_expired' },
      410,
    )
  }

  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, invite.email))
    .limit(1)
  if (existingUser) {
    return c.json(
      { error: 'An account already exists for this invitation email.', errorCode: 'account_already_exists' },
      409,
    )
  }

  const { fullName, password } = parsed.data
  let workosId = `user_prov_${crypto.createHash('sha256').update(invite.email).digest('hex').slice(0, 24)}`

  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      const { firstName, lastName } = splitFullName(fullName)
      const existingList = await workos.userManagement.listUsers({ email: invite.email })
      const existingWorkos = existingList.data[0]

      if (existingWorkos) {
        const updated = await workos.userManagement.updateUser({
          userId: existingWorkos.id,
          firstName,
          lastName,
          password,
          emailVerified: true,
        })
        workosId = updated.id
      } else {
        const createdWorkos = await workos.userManagement.createUser({
          email: invite.email,
          password,
          firstName,
          lastName,
          emailVerified: true,
        })
        workosId = createdWorkos.id
      }
    } catch (err) {
      return c.json(
        {
          error: extractWorkosErrorMessage(err, 'Unable to create authentication account.'),
          errorCode: 'auth_provider_error',
        },
        400,
      )
    }
  }

  const [createdUser] = await db
    .insert(users)
    .values({
      workosId,
      email: invite.email,
      fullName,
      phone: invite.phone,
      role: invite.role,
      districtId: invite.districtId,
      schoolId: invite.schoolId,
      isActive: true,
    })
    .returning()

  await db
    .update(userInvitations)
    .set({ acceptedAt: new Date() })
    .where(eq(userInvitations.id, invite.id))

  await recordAuditLog({
    actorId: createdUser.id,
    actorRole: createdUser.role,
    action: 'identity.invitation_accepted',
    entitySchema: 'identity',
    entityTable: 'user_invitations',
    entityId: invite.id,
    metadata: { email: createdUser.email, role: createdUser.role },
  })

  return c.json({
    ok: true,
    email: createdUser.email,
    role: createdUser.role,
    targetPortal: getTargetPortal(createdUser.role),
  })
})
