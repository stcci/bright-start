CREATE TABLE IF NOT EXISTS "identity"."password_resets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"email" text NOT NULL,
	"token_hash" text NOT NULL,
	"target_portal" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_resets_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "password_resets_email_chk" CHECK (char_length("identity"."password_resets"."email") BETWEEN 1 AND 254 AND "identity"."password_resets"."email" = lower("identity"."password_resets"."email")),
	CONSTRAINT "password_resets_target_portal_chk" CHECK ("identity"."password_resets"."target_portal" IN ('admin', 'portal')),
	CONSTRAINT "password_resets_expiry_chk" CHECK ("identity"."password_resets"."expires_at" > "identity"."password_resets"."created_at")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "identity"."password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_password_resets_user_active" ON "identity"."password_resets" USING btree ("user_id") WHERE "identity"."password_resets"."used_at" IS NULL AND "identity"."password_resets"."revoked_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_password_resets_pending_expiry" ON "identity"."password_resets" USING btree ("expires_at") WHERE "identity"."password_resets"."used_at" IS NULL AND "identity"."password_resets"."revoked_at" IS NULL;
