import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgSchema,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { users } from './identity.ts'

export const mediaSchema = pgSchema('media')

export const profileMedia = mediaSchema.table(
  'profile_media',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    objectKey: varchar('object_key', { length: 120 }).notNull().unique(),
    mimeType: varchar('mime_type', { length: 40 }).notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull(),
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('profile_media_user_idx').on(t.userId),
    check(
      'profile_media_mime_type_chk',
      sql`${t.mimeType} IN ('image/jpeg', 'image/png', 'image/webp')`,
    ),
    check('profile_media_size_chk', sql`${t.fileSizeBytes} > 0`),
    check('profile_media_status_chk', sql`${t.status} IN ('pending', 'ready')`),
  ],
)
