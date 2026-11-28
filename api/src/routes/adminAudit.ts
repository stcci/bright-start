import { Hono } from 'hono'
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from 'drizzle-orm'
import { auditLogs, dailyLoginStats, districts, loginEvents, users } from '@brightstart/db'
import { db } from '../lib/db.ts'
import { requireAdmin, type AuthVariables, type UserRole } from '../lib/session.ts'

export const adminAuditRoutes = new Hono<{ Variables: AuthVariables }>()

adminAuditRoutes.use('/admin/audit/*', requireAdmin)

const VALID_SCHEMAS = new Set(['identity', 'directory', 'gallery', 'lms'])
const VALID_ROLES = new Set<UserRole>([
  'super_admin',
  'content_admin',
  'program_admin',
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
])

function parsePositiveInt(raw: string | undefined, fallback: number, max: number): number {
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 1) return fallback
  return Math.min(Math.floor(n), max)
}

function parseIsoDayStart(raw: string | undefined): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null
  const d = new Date(`${raw}T00:00:00.000Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

function parseIsoDayEnd(raw: string | undefined): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null
  const d = new Date(`${raw}T23:59:59.999Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * GET /api/admin/audit/logs
 * Paginated, filterable activity audit trail from audit.audit_logs.
 */
adminAuditRoutes.get('/admin/audit/logs', async (c) => {
  const schemaParam = c.req.query('schema')?.trim().toLowerCase()
  const search = c.req.query('search')?.trim() ?? ''
  const fromDate = parseIsoDayStart(c.req.query('from'))
  const toDate = parseIsoDayEnd(c.req.query('to'))
  const page = parsePositiveInt(c.req.query('page'), 1, 1000)
  const pageSize = parsePositiveInt(c.req.query('pageSize'), 25, 100)
  const offset = (page - 1) * pageSize

  const conditions: SQL[] = []
  if (schemaParam && VALID_SCHEMAS.has(schemaParam)) {
    conditions.push(eq(auditLogs.entitySchema, schemaParam))
  }
  if (fromDate) {
    conditions.push(gte(auditLogs.createdAt, fromDate))
  }
  if (toDate) {
    conditions.push(lte(auditLogs.createdAt, toDate))
  }
  if (search) {
    const pattern = `%${search}%`
    const searchCond = or(
      ilike(auditLogs.action, pattern),
      ilike(auditLogs.entityTable, pattern),
      ilike(auditLogs.entitySchema, pattern),
      ilike(users.fullName, pattern),
      ilike(users.email, pattern),
    )
    if (searchCond) conditions.push(searchCond)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const [rows, countRows, schemaAggRows, last24hRows] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        actorId: auditLogs.actorId,
        actorRole: auditLogs.actorRole,
        actorName: users.fullName,
        actorEmail: users.email,
        action: auditLogs.action,
        entitySchema: auditLogs.entitySchema,
        entityTable: auditLogs.entityTable,
        entityId: auditLogs.entityId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .where(whereClause),
    db
      .select({
        schema: auditLogs.entitySchema,
        count: sql<number>`count(*)::int`,
      })
      .from(auditLogs)
      .groupBy(auditLogs.entitySchema),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(gte(auditLogs.createdAt, since24h)),
  ])

  const schemaCounts: Record<string, number> = {
    gallery: 0,
    directory: 0,
    identity: 0,
    lms: 0,
  }
  let totalAll = 0
  for (const row of schemaAggRows) {
    schemaCounts[row.schema] = row.count
    totalAll += row.count
  }

  return c.json({
    items: rows.map((r) => ({
      id: r.id,
      actorId: r.actorId,
      actorRole: r.actorRole,
      actorName: r.actorName ?? 'System',
      actorEmail: r.actorEmail ?? null,
      action: r.action,
      entitySchema: r.entitySchema as 'identity' | 'directory' | 'gallery' | 'lms',
      entityTable: r.entityTable,
      entityId: r.entityId,
      metadata: r.metadata ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    total: countRows[0]?.count ?? 0,
    totalAll,
    totalLast24h: last24hRows[0]?.count ?? 0,
    schemaCounts,
    page,
    pageSize,
  })
})

/**
 * GET /api/admin/audit/logins
 * Paginated login history from audit.login_events + daily trend from audit.daily_login_stats.
 */
adminAuditRoutes.get('/admin/audit/logins', async (c) => {
  const rangeParam = c.req.query('range')?.trim().toLowerCase() ?? '30d'
  const roleParam = c.req.query('role')?.trim() as UserRole | undefined
  const search = c.req.query('search')?.trim() ?? ''
  const fromDate = parseIsoDayStart(c.req.query('from'))
  const toDate = parseIsoDayEnd(c.req.query('to'))
  const page = parsePositiveInt(c.req.query('page'), 1, 1000)
  const pageSize = parsePositiveInt(c.req.query('pageSize'), 25, 100)
  const offset = (page - 1) * pageSize

  const rangeDays =
    rangeParam === '7d' ? 7 : rangeParam === '90d' ? 90 : rangeParam === 'all' ? null : 30

  const rangeStart =
    rangeDays !== null ? new Date(Date.now() - (rangeDays - 1) * 24 * 60 * 60 * 1000) : null
  if (rangeStart) {
    rangeStart.setUTCHours(0, 0, 0, 0)
  }

  const effectiveFrom =
    fromDate && rangeStart
      ? fromDate > rangeStart
        ? fromDate
        : rangeStart
      : (fromDate ?? rangeStart)

  const conditions: SQL[] = []
  if (roleParam && VALID_ROLES.has(roleParam)) {
    conditions.push(eq(loginEvents.role, roleParam))
  }
  if (effectiveFrom) {
    conditions.push(gte(loginEvents.loggedInAt, effectiveFrom))
  }
  if (toDate) {
    conditions.push(lte(loginEvents.loggedInAt, toDate))
  }
  if (search) {
    const pattern = `%${search}%`
    const searchCond = or(
      ilike(users.fullName, pattern),
      ilike(users.email, pattern),
      ilike(sql`coalesce(${loginEvents.ipAddress}::text, '')`, pattern),
      ilike(sql`coalesce(${districts.shortName}, '')`, pattern),
    )
    if (searchCond) conditions.push(searchCond)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const trendConditions: SQL[] = []
  if (effectiveFrom) {
    trendConditions.push(gte(dailyLoginStats.day, effectiveFrom.toISOString().slice(0, 10)))
  }
  if (toDate) {
    trendConditions.push(lte(dailyLoginStats.day, toDate.toISOString().slice(0, 10)))
  }
  if (roleParam && VALID_ROLES.has(roleParam)) {
    trendConditions.push(eq(dailyLoginStats.role, roleParam))
  }
  const trendWhere = trendConditions.length > 0 ? and(...trendConditions) : undefined

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const [rows, countRows, uniqueRows, last24hRows, trendRows] = await Promise.all([
    db
      .select({
        id: loginEvents.id,
        userId: loginEvents.userId,
        userName: users.fullName,
        userEmail: users.email,
        role: loginEvents.role,
        districtId: loginEvents.districtId,
        districtName: districts.shortName,
        ipAddress: loginEvents.ipAddress,
        loggedInAt: loginEvents.loggedInAt,
      })
      .from(loginEvents)
      .innerJoin(users, eq(loginEvents.userId, users.id))
      .leftJoin(districts, eq(loginEvents.districtId, districts.id))
      .where(whereClause)
      .orderBy(desc(loginEvents.loggedInAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginEvents)
      .innerJoin(users, eq(loginEvents.userId, users.id))
      .leftJoin(districts, eq(loginEvents.districtId, districts.id))
      .where(whereClause),
    db
      .select({ count: sql<number>`count(distinct ${loginEvents.userId})::int` })
      .from(loginEvents)
      .innerJoin(users, eq(loginEvents.userId, users.id))
      .leftJoin(districts, eq(loginEvents.districtId, districts.id))
      .where(whereClause),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginEvents)
      .where(gte(loginEvents.loggedInAt, since24h)),
    db
      .select({
        day: dailyLoginStats.day,
        count: sql<number>`sum(${dailyLoginStats.loginCount})::int`,
      })
      .from(dailyLoginStats)
      .where(trendWhere)
      .groupBy(dailyLoginStats.day)
      .orderBy(asc(dailyLoginStats.day)),
  ])

  return c.json({
    items: rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      userEmail: r.userEmail,
      role: r.role,
      districtId: r.districtId,
      districtName: r.districtName ?? null,
      ipAddress: r.ipAddress ?? null,
      loggedInAt: r.loggedInAt.toISOString(),
    })),
    total: countRows[0]?.count ?? 0,
    uniqueUsers: uniqueRows[0]?.count ?? 0,
    loginsLast24h: last24hRows[0]?.count ?? 0,
    dailyTrend: trendRows.map((t) => ({
      day: t.day,
      count: t.count,
    })),
    page,
    pageSize,
  })
})
