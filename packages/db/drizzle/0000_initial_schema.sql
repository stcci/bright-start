CREATE SCHEMA "directory";
--> statement-breakpoint
CREATE SCHEMA "identity";
--> statement-breakpoint
CREATE SCHEMA "media";
--> statement-breakpoint
CREATE SCHEMA "gallery";
--> statement-breakpoint
CREATE SCHEMA "audit";
--> statement-breakpoint
CREATE TYPE "identity"."user_role" AS ENUM('super_admin', 'content_admin', 'program_admin', 'regional_director', 'district_director', 'siso', 'stem_coordinator', 'headteacher', 'teacher');--> statement-breakpoint
CREATE TABLE "directory"."districts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" varchar(30) NOT NULL,
	"name" varchar(100) NOT NULL,
	"short_name" varchar(40) NOT NULL,
	"accent_color" char(7) NOT NULL,
	"logo_key" varchar(120),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "districts_slug_unique" UNIQUE("slug"),
	CONSTRAINT "districts_accent_color_chk" CHECK ("directory"."districts"."accent_color" ~ '^#[0-9a-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "directory"."partners" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" varchar(30) NOT NULL,
	"name" varchar(100) NOT NULL,
	"short_name" varchar(40) NOT NULL,
	"role_type" varchar(20) NOT NULL,
	"tagline" varchar(100),
	"logo_key" varchar(120),
	"photo_key" varchar(120),
	"website_url" varchar(255),
	"accent_color" char(7) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "partners_slug_unique" UNIQUE("slug"),
	CONSTRAINT "partners_role_type_chk" CHECK ("directory"."partners"."role_type" IN ('sponsor', 'implementing_partner')),
	CONSTRAINT "partners_accent_color_chk" CHECK ("directory"."partners"."accent_color" ~ '^#[0-9a-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "directory"."schools" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"district_id" uuid NOT NULL,
	"slug" varchar(100) NOT NULL,
	"name" varchar(100) NOT NULL,
	"community" varchar(80) NOT NULL,
	"cover_image_key" varchar(120),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_slug_unique" UNIQUE("slug"),
	CONSTRAINT "schools_district_name_uq" UNIQUE("district_id","name"),
	CONSTRAINT "schools_id_district_uq" UNIQUE("id","district_id")
);
--> statement-breakpoint
CREATE TABLE "identity"."users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"workos_id" text NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"phone" text,
	"role" "identity"."user_role" NOT NULL,
	"avatar_media_asset_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"district_id" uuid,
	"school_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_workos_id_unique" UNIQUE("workos_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_phone_unique" UNIQUE("phone"),
	CONSTRAINT "users_workos_id_chk" CHECK (char_length("identity"."users"."workos_id") <= 64 AND "identity"."users"."workos_id" LIKE 'user_%'),
	CONSTRAINT "users_email_chk" CHECK (char_length("identity"."users"."email") BETWEEN 1 AND 254 AND "identity"."users"."email" = lower("identity"."users"."email")),
	CONSTRAINT "users_full_name_chk" CHECK (btrim("identity"."users"."full_name") <> '' AND char_length("identity"."users"."full_name") <= 70),
	CONSTRAINT "users_phone_chk" CHECK ("identity"."users"."phone" IS NULL OR "identity"."users"."phone" ~ '^\+[1-9][0-9]{1,14}$'),
	CONSTRAINT "users_role_scope_chk" CHECK ((
        ("identity"."users"."role" IN ('super_admin', 'content_admin', 'regional_director') AND "identity"."users"."district_id" IS NULL AND "identity"."users"."school_id" IS NULL)
        OR ("identity"."users"."role" IN ('program_admin', 'district_director', 'siso', 'stem_coordinator') AND "identity"."users"."district_id" IS NOT NULL AND "identity"."users"."school_id" IS NULL)
        OR ("identity"."users"."role" IN ('headteacher', 'teacher') AND "identity"."users"."district_id" IS NOT NULL AND "identity"."users"."school_id" IS NOT NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "media"."profile_media" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"object_key" varchar(120) NOT NULL,
	"mime_type" varchar(40) NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_media_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "profile_media_mime_type_chk" CHECK ("media"."profile_media"."mime_type" IN ('image/jpeg', 'image/png', 'image/webp')),
	CONSTRAINT "profile_media_size_chk" CHECK ("media"."profile_media"."file_size_bytes" > 0),
	CONSTRAINT "profile_media_status_chk" CHECK ("media"."profile_media"."status" IN ('pending', 'ready'))
);
--> statement-breakpoint
CREATE TABLE "gallery"."categories" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"scope" varchar(10) NOT NULL,
	"name" text NOT NULL,
	"slug" varchar(80) NOT NULL,
	"accent_color" char(7) NOT NULL,
	"visibility" varchar(7) DEFAULT 'public' NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_scope_name_uq" UNIQUE("scope","name"),
	CONSTRAINT "categories_scope_slug_uq" UNIQUE("scope","slug"),
	CONSTRAINT "categories_scope_chk" CHECK ("gallery"."categories"."scope" IN ('gallery', 'stories')),
	CONSTRAINT "categories_name_chk" CHECK (btrim("gallery"."categories"."name") <> '' AND char_length("gallery"."categories"."name") <= 60),
	CONSTRAINT "categories_accent_color_chk" CHECK ("gallery"."categories"."accent_color" ~ '^#[0-9a-f]{6}$'),
	CONSTRAINT "categories_visibility_chk" CHECK ("gallery"."categories"."visibility" IN ('public', 'private'))
);
--> statement-breakpoint
CREATE TABLE "gallery"."impact_stories" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"school_id" uuid,
	"category_id" uuid,
	"title" text NOT NULL,
	"before_date_label" varchar(40) NOT NULL,
	"after_date_label" varchar(40) NOT NULL,
	"before_summary" text NOT NULL,
	"after_summary" text NOT NULL,
	"before_story" text NOT NULL,
	"intervention" text NOT NULL,
	"after_story" text NOT NULL,
	"impact_metric" varchar(60),
	"quote_text" text,
	"quote_author" varchar(100),
	"visibility" varchar(7) DEFAULT 'private' NOT NULL,
	"authored_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "impact_stories_title_chk" CHECK (btrim("gallery"."impact_stories"."title") <> '' AND char_length("gallery"."impact_stories"."title") <= 150),
	CONSTRAINT "impact_stories_visibility_chk" CHECK ("gallery"."impact_stories"."visibility" IN ('public', 'private')),
	CONSTRAINT "impact_stories_quote_chk" CHECK (("gallery"."impact_stories"."quote_text" IS NULL) = ("gallery"."impact_stories"."quote_author" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "gallery"."media_assets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"school_id" uuid,
	"title" text,
	"caption" text,
	"media_type" varchar(5) NOT NULL,
	"object_key" varchar(120) NOT NULL,
	"thumbnail_key" varchar(120),
	"duration_seconds" integer,
	"file_size_bytes" bigint NOT NULL,
	"visibility" varchar(7) DEFAULT 'private' NOT NULL,
	"uploaded_by" uuid,
	"uploaded_at" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "media_assets_title_chk" CHECK ("gallery"."media_assets"."title" IS NULL OR (btrim("gallery"."media_assets"."title") <> '' AND char_length("gallery"."media_assets"."title") <= 120)),
	CONSTRAINT "media_assets_caption_chk" CHECK ("gallery"."media_assets"."caption" IS NULL OR char_length("gallery"."media_assets"."caption") <= 500),
	CONSTRAINT "media_assets_type_chk" CHECK ("gallery"."media_assets"."media_type" IN ('image', 'video')),
	CONSTRAINT "media_assets_visibility_chk" CHECK ("gallery"."media_assets"."visibility" IN ('public', 'private'))
);
--> statement-breakpoint
CREATE TABLE "gallery"."media_category_links" (
	"asset_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_category_links_pk" PRIMARY KEY("asset_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "gallery"."story_photos" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"story_id" uuid NOT NULL,
	"phase" varchar(6) NOT NULL,
	"object_key" varchar(120) NOT NULL,
	"caption" text,
	"date_label" varchar(40),
	"is_cover" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "story_photos_phase_chk" CHECK ("gallery"."story_photos"."phase" IN ('before', 'after')),
	CONSTRAINT "story_photos_caption_chk" CHECK ("gallery"."story_photos"."caption" IS NULL OR char_length("gallery"."story_photos"."caption") <= 300)
);
--> statement-breakpoint
CREATE TABLE "audit"."audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"actor_id" uuid,
	"actor_role" "identity"."user_role",
	"action" varchar(40) NOT NULL,
	"entity_schema" varchar(20) NOT NULL,
	"entity_table" varchar(30) NOT NULL,
	"entity_id" uuid,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_logs_entity_schema_chk" CHECK ("audit"."audit_logs"."entity_schema" IN ('identity', 'directory', 'gallery', 'lms')),
	CONSTRAINT "audit_logs_metadata_size_chk" CHECK ("audit"."audit_logs"."metadata" IS NULL OR octet_length("audit"."audit_logs"."metadata"::text) <= 1024)
);
--> statement-breakpoint
CREATE TABLE "audit"."daily_login_stats" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"day" date NOT NULL,
	"district_id" uuid,
	"role" "identity"."user_role" NOT NULL,
	"login_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_login_stats_bucket_uq" UNIQUE NULLS NOT DISTINCT("day","district_id","role")
);
--> statement-breakpoint
CREATE TABLE "audit"."login_events" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"district_id" uuid,
	"role" "identity"."user_role" NOT NULL,
	"ip_address" "inet",
	"logged_in_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "directory"."schools" ADD CONSTRAINT "schools_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "directory"."districts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity"."users" ADD CONSTRAINT "users_avatar_media_asset_id_profile_media_id_fk" FOREIGN KEY ("avatar_media_asset_id") REFERENCES "media"."profile_media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity"."users" ADD CONSTRAINT "users_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "directory"."districts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity"."users" ADD CONSTRAINT "users_school_district_fk" FOREIGN KEY ("school_id","district_id") REFERENCES "directory"."schools"("id","district_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media"."profile_media" ADD CONSTRAINT "profile_media_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."impact_stories" ADD CONSTRAINT "impact_stories_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "directory"."schools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."impact_stories" ADD CONSTRAINT "impact_stories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "gallery"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."impact_stories" ADD CONSTRAINT "impact_stories_authored_by_users_id_fk" FOREIGN KEY ("authored_by") REFERENCES "identity"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."media_assets" ADD CONSTRAINT "media_assets_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "directory"."schools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."media_assets" ADD CONSTRAINT "media_assets_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "identity"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."media_category_links" ADD CONSTRAINT "media_category_links_asset_id_media_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "gallery"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."media_category_links" ADD CONSTRAINT "media_category_links_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "gallery"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery"."story_photos" ADD CONSTRAINT "story_photos_story_id_impact_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "gallery"."impact_stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "identity"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."daily_login_stats" ADD CONSTRAINT "daily_login_stats_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "directory"."districts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."login_events" ADD CONSTRAINT "login_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."login_events" ADD CONSTRAINT "login_events_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "directory"."districts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "schools_district_idx" ON "directory"."schools" USING btree ("district_id");--> statement-breakpoint
CREATE INDEX "profile_media_user_idx" ON "media"."profile_media" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "impact_stories_school_idx" ON "gallery"."impact_stories" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "media_assets_school_idx" ON "gallery"."media_assets" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "media_assets_visibility_idx" ON "gallery"."media_assets" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "media_assets_uploaded_at_idx" ON "gallery"."media_assets" USING btree ("uploaded_at" DESC);--> statement-breakpoint
CREATE UNIQUE INDEX "media_category_links_primary_uq" ON "gallery"."media_category_links" USING btree ("asset_id") WHERE "gallery"."media_category_links"."is_primary" = true;--> statement-breakpoint
CREATE INDEX "story_photos_story_idx" ON "gallery"."story_photos" USING btree ("story_id","phase","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "story_photos_cover_uq" ON "gallery"."story_photos" USING btree ("story_id") WHERE "gallery"."story_photos"."is_cover" = true;--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit"."audit_logs" USING btree ("created_at" DESC);--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit"."audit_logs" USING btree ("actor_id","created_at" DESC);--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit"."audit_logs" USING btree ("entity_schema","entity_table","entity_id");--> statement-breakpoint
CREATE INDEX "daily_login_stats_day_idx" ON "audit"."daily_login_stats" USING btree ("day" DESC);--> statement-breakpoint
CREATE INDEX "login_events_logged_in_at_idx" ON "audit"."login_events" USING btree ("logged_in_at" DESC);--> statement-breakpoint
CREATE INDEX "login_events_user_idx" ON "audit"."login_events" USING btree ("user_id","logged_in_at" DESC);--> statement-breakpoint
CREATE INDEX "login_events_district_idx" ON "audit"."login_events" USING btree ("district_id","logged_in_at" DESC);--> statement-breakpoint
CREATE VIEW "directory"."participants" AS (select "identity"."users"."id" as "user_id", "identity"."users"."full_name", "identity"."users"."email", "identity"."users"."phone", "identity"."users"."role", "identity"."users"."is_active", "directory"."districts"."id" as "district_id", "directory"."districts"."name" as "district_name", "directory"."schools"."id" as "school_id", "directory"."schools"."name" as "school_name", "directory"."schools"."community" from "identity"."users" left join "directory"."districts" on "identity"."users"."district_id" = "directory"."districts"."id" left join "directory"."schools" on "identity"."users"."school_id" = "directory"."schools"."id");