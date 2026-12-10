import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  char,
  check,
  date,
  index,
  integer,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { schools } from './directory.ts'
import { users } from './identity.ts'

export const gallerySchema = pgSchema('gallery')

export const mediaAssets = gallerySchema.table(
  'media_assets',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
    title: text('title'),
    caption: text('caption'),
    mediaType: varchar('media_type', { length: 5 }).notNull(),
    objectKey: varchar('object_key', { length: 120 }).notNull().unique(),
    thumbnailKey: varchar('thumbnail_key', { length: 120 }),
    durationSeconds: integer('duration_seconds'),
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }).notNull(),
    visibility: varchar('visibility', { length: 7 }).notNull().default('private'),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    uploadedAt: date('uploaded_at').notNull(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('media_assets_school_idx').on(t.schoolId),
    index('media_assets_visibility_idx').on(t.visibility),
    index('media_assets_uploaded_at_idx').on(sql`${t.uploadedAt} DESC`),
    index('media_assets_archived_at_idx').on(t.archivedAt),
    check(
      'media_assets_title_chk',
      sql`${t.title} IS NULL OR (btrim(${t.title}) <> '' AND char_length(${t.title}) <= 120)`,
    ),
    check(
      'media_assets_caption_chk',
      sql`${t.caption} IS NULL OR char_length(${t.caption}) <= 500`,
    ),
    check('media_assets_type_chk', sql`${t.mediaType} IN ('image', 'video')`),
    check('media_assets_visibility_chk', sql`${t.visibility} IN ('public', 'private')`),
  ],
)

export const categories = gallerySchema.table(
  'categories',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    scope: varchar('scope', { length: 10 }).notNull(),
    name: text('name').notNull(),
    slug: varchar('slug', { length: 80 }).notNull(),
    accentColor: char('accent_color', { length: 7 }).notNull(),
    visibility: varchar('visibility', { length: 7 }).notNull().default('public'),
    isSystem: boolean('is_system').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('categories_scope_name_uq').on(t.scope, t.name),
    unique('categories_scope_slug_uq').on(t.scope, t.slug),
    check('categories_scope_chk', sql`${t.scope} IN ('gallery', 'stories')`),
    check(
      'categories_name_chk',
      sql`btrim(${t.name}) <> '' AND char_length(${t.name}) <= 60`,
    ),
    check('categories_accent_color_chk', sql`${t.accentColor} ~ '^#[0-9a-f]{6}$'`),
    check('categories_visibility_chk', sql`${t.visibility} IN ('public', 'private')`),
  ],
)

export const mediaCategoryLinks = gallerySchema.table(
  'media_category_links',
  {
    assetId: uuid('asset_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    isPrimary: boolean('is_primary').notNull().default(false),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.assetId, t.categoryId], name: 'media_category_links_pk' }),
    uniqueIndex('media_category_links_primary_uq')
      .on(t.assetId)
      .where(sql`${t.isPrimary} = true`),
  ],
)

export const impactStories = gallerySchema.table(
  'impact_stories',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    beforeDateLabel: varchar('before_date_label', { length: 40 }).notNull(),
    afterDateLabel: varchar('after_date_label', { length: 40 }).notNull(),
    beforeSummary: text('before_summary').notNull(),
    afterSummary: text('after_summary').notNull(),
    beforeStory: text('before_story').notNull(),
    intervention: text('intervention').notNull(),
    afterStory: text('after_story').notNull(),
    impactMetric: varchar('impact_metric', { length: 60 }),
    quoteText: text('quote_text'),
    quoteAuthor: varchar('quote_author', { length: 100 }),
    visibility: varchar('visibility', { length: 7 }).notNull().default('private'),
    authoredBy: uuid('authored_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('impact_stories_school_idx').on(t.schoolId),
    check(
      'impact_stories_title_chk',
      sql`btrim(${t.title}) <> '' AND char_length(${t.title}) <= 150`,
    ),
    check('impact_stories_visibility_chk', sql`${t.visibility} IN ('public', 'private')`),
    check(
      'impact_stories_quote_chk',
      sql`(${t.quoteText} IS NULL) = (${t.quoteAuthor} IS NULL)`,
    ),
  ],
)

export const storyPhotos = gallerySchema.table(
  'story_photos',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    storyId: uuid('story_id')
      .notNull()
      .references(() => impactStories.id, { onDelete: 'cascade' }),
    phase: varchar('phase', { length: 6 }).notNull(),
    objectKey: varchar('object_key', { length: 120 }).notNull(),
    caption: text('caption'),
    dateLabel: varchar('date_label', { length: 40 }),
    isCover: boolean('is_cover').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    index('story_photos_story_idx').on(t.storyId, t.phase, t.sortOrder),
    uniqueIndex('story_photos_cover_uq')
      .on(t.storyId)
      .where(sql`${t.isCover} = true`),
    check('story_photos_phase_chk', sql`${t.phase} IN ('before', 'after')`),
    check(
      'story_photos_caption_chk',
      sql`${t.caption} IS NULL OR char_length(${t.caption}) <= 300`,
    ),
  ],
)
