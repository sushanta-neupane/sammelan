CREATE TYPE "public"."provider_enum" AS ENUM('email', 'google', 'apple');--> statement-breakpoint
CREATE TYPE "public"."role_enum" AS ENUM('user', 'admin', 'organizer');--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "provider" SET DEFAULT 'email'::"public"."provider_enum";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "provider" SET DATA TYPE "public"."provider_enum" USING "provider"::"public"."provider_enum";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'user'::"public"."role_enum";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."role_enum" USING "role"::"public"."role_enum";