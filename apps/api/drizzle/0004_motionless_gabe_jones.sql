ALTER TABLE "users" DROP CONSTRAINT "users_google_id_unique";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_apple_id_unique";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "social_id" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "provider" varchar(50) DEFAULT 'email' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "google_id";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "apple_id";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_social_id_unique" UNIQUE("social_id");