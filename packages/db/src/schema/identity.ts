import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  pgSchema,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { districts, schools } from './directory.ts'
import { profileMedia } from './media.ts'

export const identitySchema = pgSchema('identity')

export const userRoleEnum = identitySchema.enum('user_role', [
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
        (${t.role} IN ('super_admin', 'content_admin', 'regional_director') AND ${t.districtId} IS NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('program_admin', 'district_director', 'siso', 'stem_coordinator') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NULL)
        OR (${t.role} IN ('headteacher', 'teacher') AND ${t.districtId} IS NOT NULL AND ${t.schoolId} IS NOT NULL)
      )`,
    ),
  ],
)
