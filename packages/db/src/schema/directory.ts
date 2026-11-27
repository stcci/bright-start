import { sql } from 'drizzle-orm'
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgSchema,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const directorySchema = pgSchema('directory')

export const districts = directorySchema.table(
  'districts',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    slug: varchar('slug', { length: 30 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    shortName: varchar('short_name', { length: 40 }).notNull(),
    accentColor: char('accent_color', { length: 7 }).notNull(),
    logoKey: varchar('logo_key', { length: 120 }),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('districts_accent_color_chk', sql`${t.accentColor} ~ '^#[0-9a-f]{6}$'`)],
)

export const schools = directorySchema.table(
  'schools',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    districtId: uuid('district_id')
      .notNull()
      .references(() => districts.id, { onDelete: 'restrict' }),
    slug: varchar('slug', { length: 100 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    community: varchar('community', { length: 80 }).notNull(),
    coverImageKey: varchar('cover_image_key', { length: 120 }),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('schools_district_name_uq').on(t.districtId, t.name),
    unique('schools_id_district_uq').on(t.id, t.districtId),
    index('schools_district_idx').on(t.districtId),
  ],
)

export const partners = directorySchema.table(
  'partners',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    slug: varchar('slug', { length: 30 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    shortName: varchar('short_name', { length: 40 }).notNull(),
    roleType: varchar('role_type', { length: 20 }).notNull(),
    tagline: varchar('tagline', { length: 100 }),
    logoKey: varchar('logo_key', { length: 120 }),
    photoKey: varchar('photo_key', { length: 120 }),
    websiteUrl: varchar('website_url', { length: 255 }),
    accentColor: char('accent_color', { length: 7 }).notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('partners_role_type_chk', sql`${t.roleType} IN ('sponsor', 'implementing_partner')`),
    check('partners_accent_color_chk', sql`${t.accentColor} ~ '^#[0-9a-f]{6}$'`),
  ],
)
