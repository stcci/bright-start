-- Consolidate super_admin, content_admin, and program_admin into a single 'admin' role.
DROP VIEW IF EXISTS "directory"."participants";--> statement-breakpoint
ALTER TABLE "identity"."users" DROP CONSTRAINT IF EXISTS "users_role_scope_chk";--> statement-breakpoint
CREATE TYPE "identity"."user_role_new" AS ENUM('admin', 'regional_director', 'district_director', 'siso', 'stem_coordinator', 'headteacher', 'teacher');--> statement-breakpoint

-- Any former program_admin accounts become regional-scope 'admin' accounts
UPDATE "identity"."users"
SET "district_id" = NULL, "school_id" = NULL
WHERE "role"::text IN ('super_admin', 'content_admin', 'program_admin');--> statement-breakpoint

-- Convert users.role
ALTER TABLE "identity"."users"
  ALTER COLUMN "role" TYPE "identity"."user_role_new"
  USING (
    CASE
      WHEN "role"::text IN ('super_admin', 'content_admin', 'program_admin') THEN 'admin'
      ELSE "role"::text
    END
  )::"identity"."user_role_new";--> statement-breakpoint

-- Convert audit.audit_logs.actor_role
ALTER TABLE "audit"."audit_logs"
  ALTER COLUMN "actor_role" TYPE "identity"."user_role_new"
  USING (
    CASE
      WHEN "actor_role" IS NULL THEN NULL
      WHEN "actor_role"::text IN ('super_admin', 'content_admin', 'program_admin') THEN 'admin'
      ELSE "actor_role"::text
    END
  )::"identity"."user_role_new";--> statement-breakpoint

-- Convert audit.login_events.role
ALTER TABLE "audit"."login_events"
  ALTER COLUMN "role" TYPE "identity"."user_role_new"
  USING (
    CASE
      WHEN "role"::text IN ('super_admin', 'content_admin', 'program_admin') THEN 'admin'
      ELSE "role"::text
    END
  )::"identity"."user_role_new";--> statement-breakpoint

-- Merge any daily_login_stats rows that would collide once admin roles collapse
CREATE TEMP TABLE "_daily_login_stats_merged" AS
SELECT
  "day",
  "district_id",
  (
    CASE
      WHEN "role"::text IN ('super_admin', 'content_admin', 'program_admin') THEN 'admin'
      ELSE "role"::text
    END
  )::"identity"."user_role_new" AS "role",
  SUM("login_count")::integer AS "login_count"
FROM "audit"."daily_login_stats"
GROUP BY 1, 2, 3;--> statement-breakpoint
TRUNCATE TABLE "audit"."daily_login_stats";--> statement-breakpoint
ALTER TABLE "audit"."daily_login_stats"
  ALTER COLUMN "role" TYPE "identity"."user_role_new"
  USING "role"::text::"identity"."user_role_new";--> statement-breakpoint
INSERT INTO "audit"."daily_login_stats" ("day", "district_id", "role", "login_count")
SELECT "day", "district_id", "role", "login_count" FROM "_daily_login_stats_merged";--> statement-breakpoint
DROP TABLE "_daily_login_stats_merged";--> statement-breakpoint

-- Swap enum types cleanly
DROP TYPE "identity"."user_role";--> statement-breakpoint
ALTER TYPE "identity"."user_role_new" RENAME TO "user_role";--> statement-breakpoint

-- Restore role-scope constraint and participants view
ALTER TABLE "identity"."users"
  ADD CONSTRAINT "users_role_scope_chk" CHECK ((
    ("identity"."users"."role" IN ('admin', 'regional_director') AND "identity"."users"."district_id" IS NULL AND "identity"."users"."school_id" IS NULL)
    OR ("identity"."users"."role" IN ('district_director', 'siso', 'stem_coordinator') AND "identity"."users"."district_id" IS NOT NULL AND "identity"."users"."school_id" IS NULL)
    OR ("identity"."users"."role" IN ('headteacher', 'teacher') AND "identity"."users"."district_id" IS NOT NULL AND "identity"."users"."school_id" IS NOT NULL)
  ));--> statement-breakpoint

CREATE VIEW "directory"."participants" AS (select "identity"."users"."id" as "user_id", "identity"."users"."full_name", "identity"."users"."email", "identity"."users"."phone", "identity"."users"."role", "identity"."users"."is_active", "directory"."districts"."id" as "district_id", "directory"."districts"."name" as "district_name", "directory"."schools"."id" as "school_id", "directory"."schools"."name" as "school_name", "directory"."schools"."community" from "identity"."users" left join "directory"."districts" on "identity"."users"."district_id" = "directory"."districts"."id" left join "directory"."schools" on "identity"."users"."school_id" = "directory"."schools"."id");
