ALTER TABLE "identity"."password_resets" ADD COLUMN IF NOT EXISTS "failed_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "identity"."password_resets" ADD CONSTRAINT "password_resets_attempts_chk" CHECK ("identity"."password_resets"."failed_attempts" >= 0);
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
