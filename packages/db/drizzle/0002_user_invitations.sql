CREATE TABLE IF NOT EXISTS "identity"."user_invitations" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"phone" text,
	"role" "identity"."user_role" NOT NULL,
	"district_id" uuid,
	"school_id" uuid,
	"token_hash" text NOT NULL,
	"invited_by_user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"last_sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_invitations_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "user_invitations_email_chk" CHECK (char_length("identity"."user_invitations"."email") BETWEEN 1 AND 254 AND "identity"."user_invitations"."email" = lower("identity"."user_invitations"."email")),
	CONSTRAINT "user_invitations_full_name_chk" CHECK (btrim("identity"."user_invitations"."full_name") <> '' AND char_length("identity"."user_invitations"."full_name") <= 70),
	CONSTRAINT "user_invitations_phone_chk" CHECK ("identity"."user_invitations"."phone" IS NULL OR "identity"."user_invitations"."phone" ~ '^\+[1-9][0-9]{1,14}$'),
	CONSTRAINT "user_invitations_expiry_chk" CHECK ("identity"."user_invitations"."expires_at" > "identity"."user_invitations"."created_at"),
	CONSTRAINT "user_invitations_role_scope_chk" CHECK ((
        ("identity"."user_invitations"."role" IN ('admin', 'regional_director') AND "identity"."user_invitations"."district_id" IS NULL AND "identity"."user_invitations"."school_id" IS NULL)
        OR ("identity"."user_invitations"."role" IN ('district_director', 'siso', 'stem_coordinator') AND "identity"."user_invitations"."district_id" IS NOT NULL AND "identity"."user_invitations"."school_id" IS NULL)
        OR ("identity"."user_invitations"."role" IN ('headteacher', 'teacher') AND "identity"."user_invitations"."district_id" IS NOT NULL AND "identity"."user_invitations"."school_id" IS NOT NULL)
      ))
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "identity"."user_invitations" ADD CONSTRAINT "user_invitations_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "directory"."districts"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "identity"."user_invitations" ADD CONSTRAINT "user_invitations_invited_by_user_id_users_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "identity"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "identity"."user_invitations" ADD CONSTRAINT "user_invitations_school_district_fk" FOREIGN KEY ("school_id","district_id") REFERENCES "directory"."schools"("id","district_id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_invitations_active_email" ON "identity"."user_invitations" USING btree ("email") WHERE "identity"."user_invitations"."accepted_at" IS NULL AND "identity"."user_invitations"."revoked_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_user_invitations_pending_expiry" ON "identity"."user_invitations" USING btree ("expires_at") WHERE "identity"."user_invitations"."accepted_at" IS NULL AND "identity"."user_invitations"."revoked_at" IS NULL;
