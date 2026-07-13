CREATE TYPE "public"."event_status_enum" AS ENUM('draft', 'published', 'cancelled', 'completed');--> statement-breakpoint
CREATE TYPE "public"."order_status_enum" AS ENUM('pending', 'paid', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."provider_enum" AS ENUM('email', 'google', 'apple');--> statement-breakpoint
CREATE TYPE "public"."registration_question_type_enum" AS ENUM('text', 'textarea', 'number', 'email', 'phone', 'select', 'radio', 'checkbox', 'date');--> statement-breakpoint
CREATE TYPE "public"."registration_status_enum" AS ENUM('pending', 'confirmed', 'cancelled', 'checked_in');--> statement-breakpoint
CREATE TYPE "public"."role_enum" AS ENUM('user', 'admin', 'organizer');--> statement-breakpoint
CREATE TYPE "public"."ticket_status_enum" AS ENUM('active', 'used', 'cancelled', 'expired', 'refunded');--> statement-breakpoint
CREATE TABLE "event_registration_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"answer_text" text,
	"answer_json" json,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_registration_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"question" text NOT NULL,
	"description" text,
	"type" "registration_question_type_enum" DEFAULT 'text' NOT NULL,
	"is_required" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"options" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" integer NOT NULL,
	"status" "registration_status_enum" DEFAULT 'pending' NOT NULL,
	"qr_code" varchar(255),
	"registered_at" timestamp DEFAULT now() NOT NULL,
	"is_wishlisted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "event_registrations_qr_code_unique" UNIQUE("qr_code")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organizer_id" integer NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"location" varchar(255),
	"start_at" timestamp NOT NULL,
	"end_at" timestamp NOT NULL,
	"thumbnail" text,
	"cover_image" text,
	"meta" json,
	"registration_starts_at" timestamp,
	"registration_ends_at" timestamp,
	"max_attendees" integer,
	"requires_approval" boolean DEFAULT false NOT NULL,
	"is_registration_open" boolean DEFAULT true NOT NULL,
	"status" "event_status_enum" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" varchar(255) NOT NULL,
	"password" text,
	"social_id" varchar(255),
	"provider" "provider_enum" DEFAULT 'email' NOT NULL,
	"role" "role_enum" DEFAULT 'user' NOT NULL,
	"name" varchar(255),
	"avatar_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"last_login" timestamp,
	"is_verified" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_registration_answers" ADD CONSTRAINT "event_registration_answers_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registration_answers" ADD CONSTRAINT "event_registration_answers_question_id_event_registration_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."event_registration_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registration_questions" ADD CONSTRAINT "event_registration_questions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_organizer_id_users_id_fk" FOREIGN KEY ("organizer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_registration_answers_registration_idx" ON "event_registration_answers" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "event_registration_answers_question_idx" ON "event_registration_answers" USING btree ("question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_registration_answers_registration_question_unique" ON "event_registration_answers" USING btree ("registration_id","question_id");--> statement-breakpoint
CREATE INDEX "event_registration_questions_event_idx" ON "event_registration_questions" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_registrations_event_idx" ON "event_registrations" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_registrations_user_idx" ON "event_registrations" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_registrations_event_user_unique" ON "event_registrations" USING btree ("event_id","user_id");--> statement-breakpoint
CREATE INDEX "events_organizer_idx" ON "events" USING btree ("organizer_id");--> statement-breakpoint
CREATE INDEX "events_status_idx" ON "events" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_social_provider_idx" ON "users" USING btree ("social_id","provider");