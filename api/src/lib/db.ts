import { createDb } from '@brightstart/db'
import { env } from '../env.ts'

const { pool, db } = createDb(env.databaseUrl)

let ensureArchiveSchemaPromise: Promise<void> | null = null

/**
 * Ensures `archived_at` columns, indexes, nullable `invited_by_user_id`, and `directory.participants` view exist cleanly across rolling deploys.
 */
export function ensureArchiveSchema(): Promise<void> {
  if (!ensureArchiveSchemaPromise) {
    ensureArchiveSchemaPromise = pool
      .query(`
        ALTER TABLE "identity"."users" ADD COLUMN IF NOT EXISTS "archived_at" timestamp with time zone;
        ALTER TABLE "gallery"."media_assets" ADD COLUMN IF NOT EXISTS "archived_at" timestamp with time zone;
        ALTER TABLE "identity"."user_invitations" ALTER COLUMN "invited_by_user_id" DROP NOT NULL;
        DO $$ BEGIN
          IF EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'user_invitations_invited_by_user_id_users_id_fk'
              AND confdeltype <> 'n'
          ) THEN
            ALTER TABLE "identity"."user_invitations" DROP CONSTRAINT "user_invitations_invited_by_user_id_users_id_fk";
            ALTER TABLE "identity"."user_invitations" ADD CONSTRAINT "user_invitations_invited_by_user_id_users_id_fk"
              FOREIGN KEY ("invited_by_user_id") REFERENCES "identity"."users"("id") ON DELETE set null ON UPDATE no action;
          END IF;
        END $$;
        CREATE INDEX IF NOT EXISTS "users_archived_at_idx" ON "identity"."users" USING btree ("archived_at");
        CREATE INDEX IF NOT EXISTS "media_assets_archived_at_idx" ON "gallery"."media_assets" USING btree ("archived_at");
        CREATE OR REPLACE VIEW "directory"."participants" AS (
          select "identity"."users"."id" as "user_id",
            "identity"."users"."full_name",
            "identity"."users"."email",
            "identity"."users"."phone",
            "identity"."users"."role",
            "identity"."users"."is_active",
            "directory"."districts"."id" as "district_id",
            "directory"."districts"."name" as "district_name",
            "directory"."schools"."id" as "school_id",
            "directory"."schools"."name" as "school_name",
            "directory"."schools"."community"
          from "identity"."users"
          left join "directory"."districts" on "identity"."users"."district_id" = "directory"."districts"."id"
          left join "directory"."schools" on "identity"."users"."school_id" = "directory"."schools"."id"
          where "identity"."users"."archived_at" is null
        );
      `)
      .then(() => undefined)
      .catch((err) => {
        ensureArchiveSchemaPromise = null
        throw err
      })
  }
  return ensureArchiveSchemaPromise
}

export { pool, db }
