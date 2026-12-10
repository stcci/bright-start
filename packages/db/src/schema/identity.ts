import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { districts, schools } from './directory.ts'
import { profileMedia } from './media.ts'

export const identitySchema = pgSchema('identity')

export const userRoleEnum = identitySchema.enum('user_role', [
  'admin',
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
])

export const users = identitySchema.table(
  'users',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    workosId: text('workos_id').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    phone: text('phone').unique(),
    role: userRoleEnum('role').notNull(),
    avatarMediaAssetId: uuid('avatar_media_asset_id').references(
      (): AnyPgColumn => profileMedia.id,
      { onDelete: 'set null' },
    ),
    isActive: boolean('is_active').notNull().default(true),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    districtId: uuid('district_id').references(() => districts.id, {
      onDelete: 'restrict',
    }),
    schoolId: uuid('school_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.schoolId, t.districtId],
      foreignColumns: [schools.id, schools.districtId],
      name: 'users_school_district_fk',
    }).onDelete('restrict'),
    index('users_archived_at_idx').on(t.archivedAt),
    check(
      'users_workos_id_chk',
      sql`char_length(${t.workosId}) <= 64 AND ${t.workosId} LIKE 'user_%'`,
    ),
    check(
      'users_email_chk',
      sql`char_length(${t.email}) BETWEEN 1 AND 254 AND ${t.email} = lower(${t.email})`,
    ),
    check(
      'users_full_name_chk',
      sql`btrim(${t.fullName}) <> '' AND char_length(${t.fullName}) <= 70`,
    ),
    check(
      'users_phone_chk',
      sql`${t.phone} IS NULL OR ${t.phone} ~ '^\\+[1-9][0-9]{1,14}$'`,
    ),
    check(
      'users_role_scope_chk',
      sql`(
        (${t.role} IN ('admin', 'regional_director') AND ${t.districtId} IS NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('district_director', 'siso', 'stem_coordinator') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('headteacher', 'teacher') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NOT NULL)
      )`,
    ),
  ],
)

export const userInvitations = identitySchema.table(
  'user_invitations',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    email: text('email').notNull(),
    fullName: text('full_name').notNull(),
    phone: text('phone'),
    role: userRoleEnum('role').notNull(),
    districtId: uuid('district_id').references(() => districts.id, {
      onDelete: 'restrict',
    }),
    schoolId: uuid('school_id'),
    tokenHash: text('token_hash').notNull().unique(),
    invitedByUserId: uuid('invited_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastSentAt: timestamp('last_sent_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.schoolId, t.districtId],
      foreignColumns: [schools.id, schools.districtId],
      name: 'user_invitations_school_district_fk',
    }).onDelete('restrict'),
    check(
      'user_invitations_email_chk',
      sql`char_length(${t.email}) BETWEEN 1 AND 254 AND ${t.email} = lower(${t.email})`,
    ),
    check(
      'user_invitations_full_name_chk',
      sql`btrim(${t.fullName}) <> '' AND char_length(${t.fullName}) <= 70`,
    ),
    check(
      'user_invitations_phone_chk',
      sql`${t.phone} IS NULL OR ${t.phone} ~ '^\\+[1-9][0-9]{1,14}$'`,
    ),
    check(
      'user_invitations_expiry_chk',
      sql`${t.expiresAt} > ${t.createdAt}`,
    ),
    check(
      'user_invitations_role_scope_chk',
      sql`(
        (${t.role} IN ('admin', 'regional_director') AND ${t.districtId} IS NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('district_director', 'siso', 'stem_coordinator') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('headteacher', 'teacher') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NOT NULL)
      )`,
    ),
    uniqueIndex('idx_user_invitations_active_email')
      .on(t.email)
      .where(sql`${t.acceptedAt} IS NULL AND ${t.revokedAt} IS NULL`),
    index('idx_user_invitations_pending_expiry')
      .on(t.expiresAt)
      .where(sql`${t.acceptedAt} IS NULL AND ${t.revokedAt} IS NULL`),
  ],
)

export const passwordResets = identitySchema.table(
  'password_resets',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    targetPortal: text('target_portal').notNull(),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'password_resets_email_chk',
      sql`char_length(${t.email}) BETWEEN 1 AND 254 AND ${t.email} = lower(${t.email})`,
    ),
    check(
      'password_resets_target_portal_chk',
      sql`${t.targetPortal} IN ('admin', 'portal')`,
    ),
    check(
      'password_resets_attempts_chk',
      sql`${t.failedAttempts} >= 0`,
    ),
    check(
      'password_resets_expiry_chk',
      sql`${t.expiresAt} > ${t.createdAt}`,
    ),
    index('idx_password_resets_user_active')
      .on(t.userId)
      .where(sql`${t.usedAt} IS NULL AND ${t.revokedAt} IS NULL`),
    index('idx_password_resets_pending_expiry')
      .on(t.expiresAt)
      .where(sql`${t.usedAt} IS NULL AND ${t.revokedAt} IS NULL`),
  ],
)
