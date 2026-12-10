import { Hono } from 'hono'
import { and, asc, desc, eq, gte, isNull, ne, sql, type SQL } from 'drizzle-orm'
import {
  districts,
  loginEvents,
  profileMedia,
  schools,
  users,
} from '@brightstart/db'
import { db } from '../lib/db.ts'
import {
  ALLOWED_AVATAR_MIMES,
  buildUserProfilePayload,
  changeUserPasswordRecord,
  extractPgCode,
  removeUserAvatar,
  updateUserProfileRecord,
  uploadUserAvatarFile,
} from '../lib/profile.ts'
import { getSignedProfileObjectUrl, resolveGalleryPublicUrl } from '../lib/s3.ts'
import { requirePortalUser, type AuthVariables, type SessionUser, type UserRole } from '../lib/session.ts'
import { changePasswordSchema, updateProfileSchema } from './adminProfile.ts'

export const portalRoutes = new Hono<{ Variables: AuthVariables }>()

portalRoutes.use('/portal/overview', requirePortalUser)
portalRoutes.use('/portal/directory', requirePortalUser)
portalRoutes.use('/portal/profile', requirePortalUser)
portalRoutes.use('/portal/profile/*', requirePortalUser)

type PortalScopeKind = 'region' | 'district' | 'school'

function getScopeKind(role: UserRole): PortalScopeKind {
  if (role === 'regional_director') return 'region'
  if (role === 'district_director' || role === 'siso' || role === 'stem_coordinator') {
    return 'district'
  }
  return 'school'
}

function buildScopedUserCondition(user: SessionUser): SQL | undefined {
  const conditions: SQL[] = [ne(users.role, 'admin'), isNull(users.archivedAt)]

  if (user.role === 'regional_director') {
    return and(...conditions)
  }
  if (
    user.role === 'district_director' ||
    user.role === 'siso' ||
    user.role === 'stem_coordinator'
  ) {
    if (user.districtId) {
      conditions.push(eq(users.districtId, user.districtId))
    } else {
      conditions.push(sql`false`)
    }
    return and(...conditions)
  }

  if (user.schoolId) {
    conditions.push(eq(users.schoolId, user.schoolId))
  } else {
    conditions.push(sql`false`)
  }
  return and(...conditions)
}

/**
 * GET /api/portal/overview
 * Server-scoped overview metrics, geographic summary, and recent activity for non-admin portal roles.
 */
portalRoutes.get('/portal/overview', async (c) => {
  const user = c.get('user')
  const scopeKind = getScopeKind(user.role)
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const districtCondition =
    scopeKind === 'region'
      ? undefined
      : user.districtId
        ? eq(districts.id, user.districtId)
        : sql`false`

  const schoolCondition =
    scopeKind === 'region'
      ? undefined
      : scopeKind === 'district'
        ? user.districtId
          ? eq(schools.districtId, user.districtId)
          : sql`false`
        : user.schoolId
          ? eq(schools.id, user.schoolId)
          : sql`false`

  const userCondition = buildScopedUserCondition(user)

  const loginScopeCondition =
    user.role === 'teacher'
      ? eq(loginEvents.userId, user.id)
      : scopeKind === 'region'
        ? ne(loginEvents.role, 'admin')
        : scopeKind === 'district'
          ? user.districtId
            ? and(ne(loginEvents.role, 'admin'), eq(loginEvents.districtId, user.districtId))
            : sql`false`
          : user.schoolId
            ? and(ne(loginEvents.role, 'admin'), eq(users.schoolId, user.schoolId))
            : sql`false`

  const [districtRows, schoolRows, scopedUsers, recentLogins, loginCount30dRows] =
    await Promise.all([
      db
        .select()
        .from(districts)
        .where(districtCondition)
        .orderBy(asc(districts.sortOrder), asc(districts.name)),
      db
        .select()
        .from(schools)
        .where(schoolCondition)
        .orderBy(asc(schools.sortOrder), asc(schools.name)),
      user.role === 'teacher'
        ? Promise.resolve([])
        : db
            .select({
              id: users.id,
              role: users.role,
              isActive: users.isActive,
              districtId: users.districtId,
              schoolId: users.schoolId,
            })
            .from(users)
            .where(userCondition),
      db
        .select({
          id: loginEvents.id,
          userId: loginEvents.userId,
          userName: users.fullName,
          role: loginEvents.role,
          districtId: loginEvents.districtId,
          loggedInAt: loginEvents.loggedInAt,
        })
        .from(loginEvents)
        .innerJoin(users, eq(loginEvents.userId, users.id))
        .where(loginScopeCondition)
        .orderBy(desc(loginEvents.loggedInAt))
        .limit(8),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(loginEvents)
        .innerJoin(users, eq(loginEvents.userId, users.id))
        .where(and(loginScopeCondition, gte(loginEvents.loggedInAt, since30d))),
    ])

  const districtById = new Map(districtRows.map((d) => [d.id, d]))
  const schoolCountByDistrict = new Map<string, number>()
  for (const s of schoolRows) {
    schoolCountByDistrict.set(s.districtId, (schoolCountByDistrict.get(s.districtId) ?? 0) + 1)
  }

  const userCountByDistrict = new Map<string, number>()
  const userCountBySchool = new Map<string, number>()
  const roleBreakdown: Record<string, number> = {
    regional_director: 0,
    district_director: 0,
    siso: 0,
    stem_coordinator: 0,
    headteacher: 0,
    teacher: 0,
  }
  let activeUsersCount = 0

  for (const u of scopedUsers) {
    if (u.isActive) activeUsersCount += 1
    roleBreakdown[u.role] = (roleBreakdown[u.role] ?? 0) + 1
    if (u.districtId) {
      userCountByDistrict.set(u.districtId, (userCountByDistrict.get(u.districtId) ?? 0) + 1)
    }
    if (u.schoolId) {
      userCountBySchool.set(u.schoolId, (userCountBySchool.get(u.schoolId) ?? 0) + 1)
    }
  }

  const assignedDistrict = user.districtId ? (districtById.get(user.districtId) ?? null) : null
  const assignedSchool = user.schoolId
    ? (schoolRows.find((s) => s.id === user.schoolId) ?? null)
    : null

  return c.json({
    scopeKind,
    regionName: 'Western Region',
    assignedDistrict: assignedDistrict
      ? {
          id: assignedDistrict.id,
          name: assignedDistrict.name,
          shortName: assignedDistrict.shortName,
          accentColor: assignedDistrict.accentColor,
        }
      : null,
    assignedSchool: assignedSchool
      ? {
          id: assignedSchool.id,
          name: assignedSchool.name,
          community: assignedSchool.community,
          coverImageUrl: assignedSchool.coverImageKey
            ? resolveGalleryPublicUrl(assignedSchool.coverImageKey)
            : null,
        }
      : null,
    stats: {
      districtsCount: districtRows.length,
      schoolsCount: schoolRows.length,
      educatorsCount: user.role === 'teacher' ? null : scopedUsers.length,
      activeEducatorsCount: user.role === 'teacher' ? null : activeUsersCount,
      loginsLast30Days: loginCount30dRows[0]?.count ?? 0,
    },
    roleBreakdown: user.role === 'teacher' ? null : roleBreakdown,
    districts: districtRows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      shortName: d.shortName,
      accentColor: d.accentColor,
      logoUrl: d.logoKey ? resolveGalleryPublicUrl(d.logoKey) : null,
      schoolCount: schoolCountByDistrict.get(d.id) ?? 0,
      educatorCount: user.role === 'teacher' ? null : (userCountByDistrict.get(d.id) ?? 0),
    })),
    schools: schoolRows.map((s) => {
      const d = districtById.get(s.districtId)
      return {
        id: s.id,
        districtId: s.districtId,
        districtShortName: d?.shortName ?? 'Unknown',
        districtAccentColor: d?.accentColor ?? '#28458b',
        name: s.name,
        community: s.community,
        coverImageUrl: s.coverImageKey ? resolveGalleryPublicUrl(s.coverImageKey) : null,
        educatorCount: user.role === 'teacher' ? null : (userCountBySchool.get(s.id) ?? 0),
      }
    }),
    recentLogins: recentLogins.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      role: r.role,
      districtShortName: r.districtId ? (districtById.get(r.districtId)?.shortName ?? null) : null,
      loggedInAt: r.loggedInAt.toISOString(),
    })),
  })
})

/**
 * GET /api/portal/directory
 * Read-only, strictly role-scoped directory of districts, schools, and non-admin educators.
 */
portalRoutes.get('/portal/directory', async (c) => {
  const user = c.get('user')
  if (user.role === 'teacher') {
    return c.json(
      {
        error:
          'The educator directory is available to Headteachers, SISOs, STEM Coordinators, and Directors.',
      },
      403,
    )
  }

  const scopeKind = getScopeKind(user.role)
  const districtCondition =
    scopeKind === 'region'
      ? undefined
      : user.districtId
        ? eq(districts.id, user.districtId)
        : sql`false`

  const schoolCondition =
    scopeKind === 'region'
      ? undefined
      : scopeKind === 'district'
        ? user.districtId
          ? eq(schools.districtId, user.districtId)
          : sql`false`
        : user.schoolId
          ? eq(schools.id, user.schoolId)
          : sql`false`

  const userCondition = buildScopedUserCondition(user)

  const [districtRows, schoolRows, userRows] = await Promise.all([
    db
      .select()
      .from(districts)
      .where(districtCondition)
      .orderBy(asc(districts.sortOrder), asc(districts.name)),
    db
      .select()
      .from(schools)
      .where(schoolCondition)
      .orderBy(asc(schools.sortOrder), asc(schools.name)),
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
        districtId: users.districtId,
        schoolId: users.schoolId,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(userCondition)
      .orderBy(asc(users.fullName)),
  ])

  const districtById = new Map(districtRows.map((d) => [d.id, d]))
  const schoolById = new Map(schoolRows.map((s) => [s.id, s]))

  const schoolCountByDistrict = new Map<string, number>()
  for (const s of schoolRows) {
    schoolCountByDistrict.set(s.districtId, (schoolCountByDistrict.get(s.districtId) ?? 0) + 1)
  }

  const userCountByDistrict = new Map<string, number>()
  const userCountBySchool = new Map<string, number>()
  for (const u of userRows) {
    if (u.districtId) {
      userCountByDistrict.set(u.districtId, (userCountByDistrict.get(u.districtId) ?? 0) + 1)
    }
    if (u.schoolId) {
      userCountBySchool.set(u.schoolId, (userCountBySchool.get(u.schoolId) ?? 0) + 1)
    }
  }

  return c.json({
    scopeKind,
    districts: districtRows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      shortName: d.shortName,
      accentColor: d.accentColor,
      logoUrl: d.logoKey ? resolveGalleryPublicUrl(d.logoKey) : null,
      schoolCount: schoolCountByDistrict.get(d.id) ?? 0,
      userCount: userCountByDistrict.get(d.id) ?? 0,
    })),
    schools: schoolRows.map((s) => {
      const d = districtById.get(s.districtId)
      return {
        id: s.id,
        districtId: s.districtId,
        districtName: d?.name ?? 'Unknown district',
        districtShortName: d?.shortName ?? 'Unknown',
        districtAccentColor: d?.accentColor ?? '#28458b',
        slug: s.slug,
        name: s.name,
        community: s.community,
        coverImageUrl: s.coverImageKey ? resolveGalleryPublicUrl(s.coverImageKey) : null,
        userCount: userCountBySchool.get(s.id) ?? 0,
      }
    }),
    users: userRows.map((u) => {
      const d = u.districtId ? districtById.get(u.districtId) : undefined
      const s = u.schoolId ? schoolById.get(u.schoolId) : undefined
      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        districtId: u.districtId,
        districtName: d?.name ?? null,
        districtShortName: d?.shortName ?? null,
        schoolId: u.schoolId,
        schoolName: s?.name ?? null,
        createdAt: u.createdAt.toISOString(),
      }
    }),
  })
})

portalRoutes.get('/portal/profile', async (c) => {
  const sessionUser = c.get('user')
  const profile = await buildUserProfilePayload(sessionUser.id)
  if (!profile) {
    return c.json({ error: 'Account not found' }, 404)
  }
  return c.json({ ok: true, profile })
})

portalRoutes.patch('/portal/profile', async (c) => {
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

portalRoutes.post('/portal/profile/password', async (c) => {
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

portalRoutes.get('/portal/profile/avatar', async (c) => {
  const user = c.get('user')
  if (!user.avatarMediaAssetId) {
    return c.json({ avatarUrl: null })
  }

  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, user.avatarMediaAssetId))
    .limit(1)

  if (!asset || asset.status !== 'ready') {
    return c.json({ avatarUrl: null })
  }

  const avatarUrl = await getSignedProfileObjectUrl(asset.objectKey)
  return c.json({ avatarUrl })
})

portalRoutes.post('/portal/profile/avatar', async (c) => {
  const user = c.get('user')
  const form = await c.req.formData()
  const file = form.get('file')

  if (!(file instanceof File)) {
    return c.json({ error: 'Missing file in form data' }, 400)
  }
  if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
    return c.json({ error: 'Avatar must be JPEG, PNG, or WebP' }, 400)
  }

  const result = await uploadUserAvatarFile(user, file)
  if (!result.ok) {
    return c.json({ error: result.error }, 400)
  }
  return c.json(result)
})

portalRoutes.delete('/portal/profile/avatar', async (c) => {
  await removeUserAvatar(c.get('user'))
  return c.json({ ok: true, avatarUrl: null })
})
