import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  inet,
  integer,
  jsonb,
  pgSchema,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { districts } from './directory.ts'
import { userRoleEnum, users } from './identity.ts'

export const auditSchema = pgSchema('audit')

export const auditLogs = auditSchema.table(
  'audit_logs',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    actorRole: userRoleEnum('actor_role'),
    action: varchar('action', { length: 40 }).notNull(),
    entitySchema: varchar('entity_schema', { length: 20 }).notNull(),
    entityTable: varchar('entity_table', { length: 30 }).notNull(),
    entityId: uuid('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_logs_created_at_idx').on(sql`${t.createdAt} DESC`),
    index('audit_logs_actor_idx').on(t.actorId, sql`${t.createdAt} DESC`),
    index('audit_logs_entity_idx').on(t.entitySchema, t.entityTable, t.entityId),
    check(
      'audit_logs_entity_schema_chk',
      sql`${t.entitySchema} IN ('identity', 'directory', 'gallery', 'lms')`,
    ),
    check(
      'audit_logs_metadata_size_chk',
      sql`${t.metadata} IS NULL OR octet_length(${t.metadata}::text) <= 1024`,
    ),
  ],
)

export const loginEvents = auditSchema.table(
  'login_events',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    districtId: uuid('district_id').references(() => districts.id, { onDelete: 'set null' }),
    role: userRoleEnum('role').notNull(),
    ipAddress: inet('ip_address'),
    loggedInAt: timestamp('logged_in_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('login_events_logged_in_at_idx').on(sql`${t.loggedInAt} DESC`),
    index('login_events_user_idx').on(t.userId, sql`${t.loggedInAt} DESC`),
    index('login_events_district_idx').on(t.districtId, sql`${t.loggedInAt} DESC`),
  ],
)

export const dailyLoginStats = auditSchema.table(
  'daily_login_stats',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    day: date('day').notNull(),
    districtId: uuid('district_id').references(() => districts.id, { onDelete: 'set null' }),
    role: userRoleEnum('role').notNull(),
    loginCount: integer('login_count').notNull().default(0),
  },
  (t) => [
    unique('daily_login_stats_bucket_uq')
      .on(t.day, t.districtId, t.role)
      .nullsNotDistinct(),
    index('daily_login_stats_day_idx').on(sql`${t.day} DESC`),
  ],
)
