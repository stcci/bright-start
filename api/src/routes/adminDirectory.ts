import crypto from 'node:crypto'
import { Hono } from 'hono'
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import {
  districts,
  partners,
  passwordResets,
  profileMedia,
  schools,
  users,
} from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from '../lib/audit.ts'
import { db, ensureArchiveSchema } from '../lib/db.ts'
import { deleteObject, resolveGalleryPublicUrl } from '../lib/s3.ts'
import { requireAdmin, type AuthVariables, type UserRole } from '../lib/session.ts'
import {
  extractWorkosErrorMessage,
  getWorkOS,
  isRealWorkosUserId,
  isWorkOSConfigured,
  splitFullName,
} from '../lib/workos.ts'

export const adminDirectoryRoutes = new Hono<{ Variables: AuthVariables }>()

const USER_ROLES = [
  'admin',
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
] as const

const REGIONAL_ROLES = new Set<UserRole>(['admin', 'regional_director'])
const DISTRICT_ROLES = new Set<UserRole>([
  'district_director',
  'siso',
  'stem_coordinator',
])
const SCHOOL_ROLES = new Set<UserRole>(['headteacher', 'teacher'])

const hexColorSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^#[0-9a-f]{6}$/, 'Accent color must be a 6-digit hex color (e.g. #28458b)')

const slugify = (input: string, maxLen: number): string =>
  input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen) || 'item'

function extractPgCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null
  if ('code' in err && typeof err.code === 'string') return err.code
  if ('cause' in err) return extractPgCode(err.cause)
  return null
}

async function buildAdminDirectorySnapshot() {
  await ensureArchiveSchema()

  const [districtRows, schoolRows, partnerRows, userRows] = await Promise.all([
    db.select().from(districts).orderBy(asc(districts.sortOrder), asc(districts.name)),
    db.select().from(schools).orderBy(asc(schools.sortOrder), asc(schools.name)),
    db.select().from(partners).orderBy(asc(partners.sortOrder), asc(partners.name)),
    db.select().from(users).orderBy(desc(users.createdAt)),
  ])

  const districtById = new Map(districtRows.map((d) => [d.id, d]))
  const schoolById = new Map(schoolRows.map((s) => [s.id, s]))

  const schoolCountByDistrict = new Map<string, number>()
  for (const s of schoolRows) {
    schoolCountByDistrict.set(s.districtId, (schoolCountByDistrict.get(s.districtId) ?? 0) + 1)
  }

  const activeUsers = userRows.filter((u) => !u.archivedAt)
  const archivedUsersRaw = [...userRows.filter((u) => Boolean(u.archivedAt))].sort(
    (a, b) => (b.archivedAt?.getTime() ?? 0) - (a.archivedAt?.getTime() ?? 0),
  )

  const userCountByDistrict = new Map<string, number>()
  const userCountBySchool = new Map<string, number>()
  for (const u of activeUsers) {
    if (u.districtId) {
      userCountByDistrict.set(u.districtId, (userCountByDistrict.get(u.districtId) ?? 0) + 1)
    }
    if (u.schoolId) {
      userCountBySchool.set(u.schoolId, (userCountBySchool.get(u.schoolId) ?? 0) + 1)
    }
  }

  const mapDirectoryUser = (u: (typeof userRows)[number]) => {
    const district = u.districtId ? districtById.get(u.districtId) : undefined
    const school = u.schoolId ? schoolById.get(u.schoolId) : undefined
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      archivedAt: u.archivedAt ? u.archivedAt.toISOString() : null,
      districtId: u.districtId,
      districtName: district?.shortName ?? district?.name ?? null,
      schoolId: u.schoolId,
      schoolName: school?.name ?? null,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }
  }

  return {
    districts: districtRows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      shortName: d.shortName,
      accentColor: d.accentColor,
      logoKey: d.logoKey,
      logoUrl: d.logoKey ? resolveGalleryPublicUrl(d.logoKey) : null,
      sortOrder: d.sortOrder,
      schoolCount: schoolCountByDistrict.get(d.id) ?? 0,
      userCount: userCountByDistrict.get(d.id) ?? 0,
      createdAt: d.createdAt.toISOString(),
    })),
    schools: schoolRows.map((s) => {
      const district = districtById.get(s.districtId)
      return {
        id: s.id,
        districtId: s.districtId,
        districtName: district?.name ?? 'Unknown district',
        districtShortName: district?.shortName ?? 'Unknown',
        districtAccentColor: district?.accentColor ?? '#28458b',
        slug: s.slug,
        name: s.name,
        community: s.community,
        coverImageKey: s.coverImageKey,
        coverImageUrl: s.coverImageKey ? resolveGalleryPublicUrl(s.coverImageKey) : null,
        sortOrder: s.sortOrder,
        userCount: userCountBySchool.get(s.id) ?? 0,
        createdAt: s.createdAt.toISOString(),
      }
    }),
    partners: partnerRows.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      shortName: p.shortName,
      roleType: p.roleType as 'sponsor' | 'implementing_partner',
      tagline: p.tagline,
      logoKey: p.logoKey,
      logoUrl: p.logoKey ? resolveGalleryPublicUrl(p.logoKey) : null,
      photoKey: p.photoKey,
      photoUrl: p.photoKey ? resolveGalleryPublicUrl(p.photoKey) : null,
      websiteUrl: p.websiteUrl,
      accentColor: p.accentColor,
      sortOrder: p.sortOrder,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    })),
    users: activeUsers.map(mapDirectoryUser),
    archivedUsers: archivedUsersRaw.map(mapDirectoryUser),
  }
}

adminDirectoryRoutes.use('/admin/directory', requireAdmin)
adminDirectoryRoutes.use('/admin/directory/*', requireAdmin)

adminDirectoryRoutes.get('/admin/directory', async (c) => {
  const snapshot = await buildAdminDirectorySnapshot()
  return c.json(snapshot)
})

/* -------------------------------------------------------------------------- */
/* Districts CRUD                                                             */
/* -------------------------------------------------------------------------- */

const createDistrictSchema = z.object({
  name: z.string().trim().min(2).max(100),
  shortName: z.string().trim().min(2).max(40),
  slug: z.string().trim().min(2).max(30).optional(),
  accentColor: hexColorSchema.default('#28458b'),
  logoKey: z.string().trim().max(120).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
})

const updateDistrictSchema = createDistrictSchema.partial()

adminDirectoryRoutes.post('/admin/directory/districts', async (c) => {
  const actor = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = createDistrictSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid district payload' }, 400)
  }

  const data = parsed.data
  const slug = slugify(data.slug ?? data.shortName, 30)

  try {
    const [created] = await db
      .insert(districts)
      .values({
        slug,
        name: data.name,
        shortName: data.shortName,
        accentColor: data.accentColor,
        logoKey: data.logoKey ?? null,
        sortOrder: data.sortOrder ?? 0,
      })
      .returning()

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.district_created',
      entitySchema: 'directory',
      entityTable: 'districts',
      entityId: created.id,
      metadata: { name: created.name, slug: created.slug },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, id: created.id, ...snapshot }, 201)
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A district with this slug already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.patch('/admin/directory/districts/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = updateDistrictSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid district update' }, 400)
  }

  const data = parsed.data
  const patch: Partial<typeof districts.$inferInsert> = {}
  if (data.name !== undefined) patch.name = data.name
  if (data.shortName !== undefined) patch.shortName = data.shortName
  if (data.slug !== undefined) patch.slug = slugify(data.slug, 30)
  if (data.accentColor !== undefined) patch.accentColor = data.accentColor
  if (data.logoKey !== undefined) patch.logoKey = data.logoKey
  if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder

  try {
    const [updated] = await db
      .update(districts)
      .set(patch)
      .where(eq(districts.id, id))
      .returning()

    if (!updated) {
      return c.json({ error: 'District not found' }, 404)
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.district_updated',
      entitySchema: 'directory',
      entityTable: 'districts',
      entityId: updated.id,
      metadata: { name: updated.name },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A district with this slug already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.delete('/admin/directory/districts/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')

  try {
    const [deleted] = await db.delete(districts).where(eq(districts.id, id)).returning()
    if (!deleted) {
      return c.json({ error: 'District not found' }, 404)
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.district_deleted',
      entitySchema: 'directory',
      entityTable: 'districts',
      entityId: deleted.id,
      metadata: { name: deleted.name },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23503') {
      return c.json(
        {
          error:
            'This district still has partner schools or users assigned to it. Reassign or remove them first.',
        },
        409,
      )
    }
    throw err
  }
})

/* -------------------------------------------------------------------------- */
/* Schools CRUD                                                               */
/* -------------------------------------------------------------------------- */

const createSchoolSchema = z.object({
  districtId: z.string().uuid('Select a valid district'),
  name: z.string().trim().min(2).max(100),
  community: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100).optional(),
  coverImageKey: z.string().trim().max(120).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
})

const updateSchoolSchema = createSchoolSchema.partial()

adminDirectoryRoutes.post('/admin/directory/schools', async (c) => {
  const actor = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = createSchoolSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid school payload' }, 400)
  }

  const data = parsed.data
  const slug = slugify(data.slug ?? data.name, 100)

  try {
    const [created] = await db
      .insert(schools)
      .values({
        districtId: data.districtId,
        slug,
        name: data.name,
        community: data.community,
        coverImageKey: data.coverImageKey ?? null,
        sortOrder: data.sortOrder ?? 0,
      })
      .returning()

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.school_created',
      entitySchema: 'directory',
      entityTable: 'schools',
      entityId: created.id,
      metadata: { name: created.name, districtId: created.districtId },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, id: created.id, ...snapshot }, 201)
  } catch (err) {
    const code = extractPgCode(err)
    if (code === '23505') {
      return c.json({ error: 'A school with this name or slug already exists.' }, 409)
    }
    if (code === '23503') {
      return c.json({ error: 'Selected district does not exist.' }, 400)
    }
    throw err
  }
})

adminDirectoryRoutes.patch('/admin/directory/schools/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = updateSchoolSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid school update' }, 400)
  }

  const data = parsed.data
  const patch: Partial<typeof schools.$inferInsert> = {}
  if (data.districtId !== undefined) patch.districtId = data.districtId
  if (data.name !== undefined) patch.name = data.name
  if (data.community !== undefined) patch.community = data.community
  if (data.slug !== undefined) patch.slug = slugify(data.slug, 100)
  if (data.coverImageKey !== undefined) patch.coverImageKey = data.coverImageKey
  if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder

  try {
    const [updated] = await db.update(schools).set(patch).where(eq(schools.id, id)).returning()
    if (!updated) {
      return c.json({ error: 'School not found' }, 404)
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.school_updated',
      entitySchema: 'directory',
      entityTable: 'schools',
      entityId: updated.id,
      metadata: { name: updated.name },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    const code = extractPgCode(err)
    if (code === '23505') {
      return c.json({ error: 'A school with this name or slug already exists.' }, 409)
    }
    if (code === '23503') {
      return c.json(
        {
          error:
            'Cannot change district while educators are assigned to this school. Update those users first.',
        },
        409,
      )
    }
    throw err
  }
})

adminDirectoryRoutes.delete('/admin/directory/schools/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')

  try {
    const [deleted] = await db.delete(schools).where(eq(schools.id, id)).returning()
    if (!deleted) {
      return c.json({ error: 'School not found' }, 404)
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.school_deleted',
      entitySchema: 'directory',
      entityTable: 'schools',
      entityId: deleted.id,
      metadata: { name: deleted.name },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23503') {
      return c.json(
        {
          error:
            'This school has assigned educators or gallery items linked to it. Reassign or remove them first.',
        },
        409,
      )
    }
    throw err
  }
})

/* -------------------------------------------------------------------------- */
/* Partners CRUD                                                              */
/* -------------------------------------------------------------------------- */

const createPartnerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  shortName: z.string().trim().min(2).max(40),
  slug: z.string().trim().min(2).max(30).optional(),
  roleType: z.enum(['sponsor', 'implementing_partner']),
  tagline: z.string().trim().max(100).nullable().optional(),
  logoKey: z.string().trim().max(120).nullable().optional(),
  photoKey: z.string().trim().max(120).nullable().optional(),
  websiteUrl: z
    .string()
    .trim()
    .max(255)
    .refine(
      (v) => v === '' || /^https?:\/\/.+/i.test(v),
      'Website URL must start with http:// or https://',
    )
    .nullable()
    .optional(),
  accentColor: hexColorSchema.default('#28458b'),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
})

const updatePartnerSchema = createPartnerSchema.partial()

adminDirectoryRoutes.post('/admin/directory/partners', async (c) => {
  const actor = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = createPartnerSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid partner payload' }, 400)
  }

  const data = parsed.data
  const slug = slugify(data.slug ?? data.shortName, 30)

  try {
    const [created] = await db
      .insert(partners)
      .values({
        slug,
        name: data.name,
        shortName: data.shortName,
        roleType: data.roleType,
        tagline: data.tagline?.trim() || null,
        logoKey: data.logoKey ?? null,
        photoKey: data.photoKey ?? null,
        websiteUrl: data.websiteUrl?.trim() || null,
        accentColor: data.accentColor,
        sortOrder: data.sortOrder ?? 0,
        isActive: data.isActive ?? true,
      })
      .returning()

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.partner_created',
      entitySchema: 'directory',
      entityTable: 'partners',
      entityId: created.id,
      metadata: { name: created.name, roleType: created.roleType },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, id: created.id, ...snapshot }, 201)
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A partner with this slug already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.patch('/admin/directory/partners/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = updatePartnerSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid partner update' }, 400)
  }

  const data = parsed.data
  const patch: Partial<typeof partners.$inferInsert> = {
    updatedAt: new Date(),
  }
  if (data.name !== undefined) patch.name = data.name
  if (data.shortName !== undefined) patch.shortName = data.shortName
  if (data.slug !== undefined) patch.slug = slugify(data.slug, 30)
  if (data.roleType !== undefined) patch.roleType = data.roleType
  if (data.tagline !== undefined) patch.tagline = data.tagline?.trim() || null
  if (data.logoKey !== undefined) patch.logoKey = data.logoKey
  if (data.photoKey !== undefined) patch.photoKey = data.photoKey
  if (data.websiteUrl !== undefined) patch.websiteUrl = data.websiteUrl?.trim() || null
  if (data.accentColor !== undefined) patch.accentColor = data.accentColor
  if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder
  if (data.isActive !== undefined) patch.isActive = data.isActive

  try {
    const [updated] = await db
      .update(partners)
      .set(patch)
      .where(eq(partners.id, id))
      .returning()

    if (!updated) {
      return c.json({ error: 'Partner not found' }, 404)
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'directory.partner_updated',
      entitySchema: 'directory',
      entityTable: 'partners',
      entityId: updated.id,
      metadata: { name: updated.name, isActive: updated.isActive },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A partner with this slug already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.delete('/admin/directory/partners/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')

  const [deleted] = await db.delete(partners).where(eq(partners.id, id)).returning()
  if (!deleted) {
    return c.json({ error: 'Partner not found' }, 404)
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'directory.partner_deleted',
    entitySchema: 'directory',
    entityTable: 'partners',
    entityId: deleted.id,
    metadata: { name: deleted.name },
  })

  const snapshot = await buildAdminDirectorySnapshot()
  return c.json({ ok: true, ...snapshot })
})

/* -------------------------------------------------------------------------- */
/* Users & Roles CRUD (identity.users, surfaced inside Directory module)      */
/* -------------------------------------------------------------------------- */

const phoneSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || /^\+[1-9][0-9]{1,14}$/.test(v),
    'Phone must be in E.164 format (e.g. +233241234567)',
  )
  .nullable()
  .optional()

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or fewer')
  .optional()
  .or(z.literal(''))

const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(70),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: phoneSchema,
  password: passwordSchema,
  role: z.enum(USER_ROLES),
  districtId: z.string().uuid().nullable().optional(),
  schoolId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
})

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(70).optional(),
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  phone: phoneSchema,
  password: passwordSchema,
  role: z.enum(USER_ROLES).optional(),
  districtId: z.string().uuid().nullable().optional(),
  schoolId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
})

async function resolveRoleScope(
  role: UserRole,
  districtId: string | null | undefined,
  schoolId: string | null | undefined,
): Promise<{ ok: true; districtId: string | null; schoolId: string | null } | { ok: false; error: string }> {
  if (REGIONAL_ROLES.has(role)) {
    return { ok: true, districtId: null, schoolId: null }
  }

  if (DISTRICT_ROLES.has(role)) {
    if (!districtId) {
      return { ok: false, error: 'Select a district for this role.' }
    }
    return { ok: true, districtId, schoolId: null }
  }

  if (SCHOOL_ROLES.has(role)) {
    if (!schoolId) {
      return { ok: false, error: 'Select a partner school for this role.' }
    }
    // Always derive district from the selected Partner School
    const [school] = await db
      .select({ id: schools.id, districtId: schools.districtId })
      .from(schools)
      .where(eq(schools.id, schoolId))
      .limit(1)
    if (!school) {
      return { ok: false, error: 'Selected partner school was not found.' }
    }
    return { ok: true, districtId: school.districtId, schoolId: school.id }
  }

  return { ok: false, error: 'Unsupported role' }
}

adminDirectoryRoutes.post('/admin/directory/users', async (c) => {
  const actor = c.get('user')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = createUserSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid user payload' }, 400)
  }

  await ensureArchiveSchema()

  const data = parsed.data
  const [existingByEmail] = await db
    .select({ id: users.id, archivedAt: users.archivedAt })
    .from(users)
    .where(eq(users.email, data.email))
    .limit(1)
  if (existingByEmail) {
    return c.json(
      {
        error: existingByEmail.archivedAt
          ? 'An archived user account with this email already exists. Restore it from the Archived tab or delete it permanently first.'
          : 'A user with this email address already exists.',
      },
      409,
    )
  }

  const scope = await resolveRoleScope(data.role, data.districtId, data.schoolId)
  if (!scope.ok) {
    return c.json({ error: scope.error }, 400)
  }

  const initialPassword = data.password?.trim() ? data.password : undefined
  let workosId = `user_prov_${crypto.createHash('sha256').update(data.email).digest('hex').slice(0, 24)}`

  // Sync user account + password with WorkOS User Management when configured
  if (isWorkOSConfigured()) {
    if (!initialPassword) {
      return c.json(
        { error: 'Please set an initial password (at least 8 characters) for the new account.' },
        400,
      )
    }

    try {
      const workos = getWorkOS()
      const { firstName, lastName } = splitFullName(data.fullName)
      const existingList = await workos.userManagement.listUsers({ email: data.email })
      const existingWorkos = existingList.data[0]

      if (existingWorkos) {
        const updated = await workos.userManagement.updateUser({
          userId: existingWorkos.id,
          firstName,
          lastName,
          password: initialPassword,
          emailVerified: true,
        })
        workosId = updated.id
      } else {
        const createdWorkos = await workos.userManagement.createUser({
          email: data.email,
          password: initialPassword,
          firstName,
          lastName,
          emailVerified: true,
        })
        workosId = createdWorkos.id
      }
    } catch (err) {
      return c.json(
        { error: extractWorkosErrorMessage(err, 'Unable to create authentication account.') },
        400,
      )
    }
  }

  try {
    const [created] = await db
      .insert(users)
      .values({
        workosId,
        email: data.email,
        fullName: data.fullName,
        phone: data.phone?.trim() || null,
        role: data.role,
        districtId: scope.districtId,
        schoolId: scope.schoolId,
        isActive: data.isActive ?? true,
      })
      .returning()

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'identity.user_created',
      entitySchema: 'identity',
      entityTable: 'users',
      entityId: created.id,
      metadata: { email: created.email, role: created.role },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, id: created.id, ...snapshot }, 201)
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A user with this email or phone number already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.patch('/admin/directory/users/:id', async (c) => {
  const actor = c.get('user')
  const id = c.req.param('id')
  const rawBody: unknown = await c.req.json().catch(() => null)
  const parsed = updateUserSchema.safeParse(rawBody)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid user update' }, 400)
  }

  await ensureArchiveSchema()

  const [existing] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!existing) {
    return c.json({ error: 'User not found' }, 404)
  }
  if (existing.archivedAt) {
    return c.json({ error: 'Restore this user from the Archived tab before editing.' }, 400)
  }

  const data = parsed.data

  if (id === actor.id && data.isActive === false) {
    return c.json({ error: 'You cannot deactivate your own administrator account.' }, 400)
  }

  const nextRole = data.role ?? existing.role
  const nextDistrictInput =
    data.districtId !== undefined ? data.districtId : existing.districtId
  const nextSchoolInput = data.schoolId !== undefined ? data.schoolId : existing.schoolId

  const scope = await resolveRoleScope(nextRole, nextDistrictInput, nextSchoolInput)
  if (!scope.ok) {
    return c.json({ error: scope.error }, 400)
  }

  const nextPassword = data.password?.trim() ? data.password : undefined
  const nextFullName = data.fullName ?? existing.fullName
  const nextEmail = data.email ?? existing.email
  let nextWorkosId = existing.workosId

  if (isWorkOSConfigured()) {
    try {
      const workos = getWorkOS()
      const { firstName, lastName } = splitFullName(nextFullName)

      if (isRealWorkosUserId(existing.workosId)) {
        await workos.userManagement.updateUser({
          userId: existing.workosId,
          email: nextEmail !== existing.email ? nextEmail : undefined,
          firstName,
          lastName,
          ...(nextPassword ? { password: nextPassword } : {}),
        })
      } else if (nextPassword) {
        // Legacy dev/provisioned account receiving a password — provision/link in WorkOS now
        const existingList = await workos.userManagement.listUsers({ email: nextEmail })
        const found = existingList.data[0]
        if (found) {
          const updated = await workos.userManagement.updateUser({
            userId: found.id,
            firstName,
            lastName,
            password: nextPassword,
            emailVerified: true,
          })
          nextWorkosId = updated.id
        } else {
          const created = await workos.userManagement.createUser({
            email: nextEmail,
            password: nextPassword,
            firstName,
            lastName,
            emailVerified: true,
          })
          nextWorkosId = created.id
        }
      }
    } catch (err) {
      return c.json(
        { error: extractWorkosErrorMessage(err, 'Unable to update authentication account.') },
        400,
      )
    }
  }

  const patch: Partial<typeof users.$inferInsert> = {
    workosId: nextWorkosId,
    role: nextRole,
    districtId: scope.districtId,
    schoolId: scope.schoolId,
    updatedAt: new Date(),
  }
  if (data.fullName !== undefined) patch.fullName = data.fullName
  if (data.email !== undefined) patch.email = data.email
  if (data.phone !== undefined) patch.phone = data.phone?.trim() || null
  if (data.isActive !== undefined) patch.isActive = data.isActive

  try {
    const [updated] = await db.update(users).set(patch).where(eq(users.id, id)).returning()

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'identity.user_updated',
      entitySchema: 'identity',
      entityTable: 'users',
      entityId: updated.id,
      metadata: { role: updated.role, isActive: updated.isActive },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23505') {
      return c.json({ error: 'A user with this email or phone number already exists.' }, 409)
    }
    throw err
  }
})

adminDirectoryRoutes.post('/admin/directory/users/:id/archive', async (c) => {
  await ensureArchiveSchema()
  const actor = c.get('user')
  const id = c.req.param('id')

  if (id === actor.id) {
    return c.json({ error: 'You cannot archive your own administrator account.' }, 400)
  }

  const [existing] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!existing) {
    return c.json({ error: 'User not found' }, 404)
  }
  if (existing.archivedAt) {
    return c.json({ error: 'This user account is already archived.' }, 400)
  }

  const now = new Date()
  const [archived] = await db
    .update(users)
    .set({
      isActive: false,
      archivedAt: now,
      updatedAt: now,
    })
    .where(eq(users.id, id))
    .returning()

  await db
    .update(passwordResets)
    .set({ revokedAt: now })
    .where(
      and(
        eq(passwordResets.userId, id),
        isNull(passwordResets.usedAt),
        isNull(passwordResets.revokedAt),
      ),
    )

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'identity.user_archived',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: archived.id,
    metadata: { email: archived.email, role: archived.role },
  })

  const snapshot = await buildAdminDirectorySnapshot()
  return c.json({ ok: true, ...snapshot })
})

adminDirectoryRoutes.post('/admin/directory/users/:id/restore', async (c) => {
  await ensureArchiveSchema()
  const actor = c.get('user')
  const id = c.req.param('id')

  const [existing] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!existing) {
    return c.json({ error: 'User not found' }, 404)
  }
  if (!existing.archivedAt) {
    return c.json({ error: 'This user account is not archived.' }, 400)
  }

  const now = new Date()
  const [restored] = await db
    .update(users)
    .set({
      archivedAt: null,
      isActive: true,
      updatedAt: now,
    })
    .where(eq(users.id, id))
    .returning()

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'identity.user_restored',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: restored.id,
    metadata: { email: restored.email, role: restored.role, isActive: restored.isActive },
  })

  const snapshot = await buildAdminDirectorySnapshot()
  return c.json({ ok: true, ...snapshot })
})

adminDirectoryRoutes.delete('/admin/directory/users/:id', async (c) => {
  await ensureArchiveSchema()
  const actor = c.get('user')
  const id = c.req.param('id')

  if (id === actor.id) {
    return c.json({ error: 'You cannot delete your own administrator account.' }, 400)
  }

  const [existing] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!existing) {
    return c.json({ error: 'User not found' }, 404)
  }
  if (!existing.archivedAt) {
    return c.json(
      { error: 'Archive this user account before permanently deleting it.' },
      400,
    )
  }

  try {
    const profilePhotos = await db
      .select({ objectKey: profileMedia.objectKey })
      .from(profileMedia)
      .where(eq(profileMedia.userId, id))

    const [deleted] = await db.delete(users).where(eq(users.id, id)).returning()
    if (!deleted) {
      return c.json({ error: 'User not found' }, 404)
    }

    for (const pm of profilePhotos) {
      await deleteObject(env.s3ProfileBucket, pm.objectKey).catch(() => {})
    }

    if (isWorkOSConfigured() && isRealWorkosUserId(deleted.workosId)) {
      try {
        const workos = getWorkOS()
        await workos.userManagement.deleteUser(deleted.workosId)
      } catch (workosErr) {
        console.warn('[WorkOS deleteUser warning]', workosErr)
      }
    }

    await recordAuditLog({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'identity.user_deleted',
      entitySchema: 'identity',
      entityTable: 'users',
      entityId: deleted.id,
      metadata: { email: deleted.email, role: deleted.role },
    })

    const snapshot = await buildAdminDirectorySnapshot()
    return c.json({ ok: true, ...snapshot })
  } catch (err) {
    if (extractPgCode(err) === '23503') {
      return c.json(
        {
          error:
            'This user still owns database records that prevent permanent deletion. Keep the account archived instead.',
        },
        409,
      )
    }
    throw err
  }
})
