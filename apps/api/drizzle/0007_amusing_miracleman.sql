CREATE TYPE "public"."registration_sub_event_status_enum" AS ENUM('selected', 'confirmed', 'cancelled', 'used');--> statement-breakpoint
CREATE TYPE "public"."sub_event_pass_status_enum" AS ENUM('active', 'used', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."sub_event_scan_mode_enum" AS ENUM('single_use', 'multi_use');--> statement-breakpoint
CREATE TYPE "public"."sub_event_type_enum" AS ENUM('food', 'parking', 'session', 'addon', 'other');--> statement-breakpoint
CREATE TABLE "event_sub_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"type" "sub_event_type_enum" DEFAULT 'addon' NOT NULL,
	"scan_mode" "sub_event_scan_mode_enum" DEFAULT 'single_use' NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"capacity" integer,
	"max_per_registration" integer DEFAULT 1 NOT NULL,
	"starts_at" timestamp,
	"ends_at" timestamp,
	"is_required" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registration_sub_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_id" uuid NOT NULL,
	"sub_event_id" uuid NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"status" "registration_sub_event_status_enum" DEFAULT 'selected' NOT NULL,
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sub_event_passes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_sub_event_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"sub_event_id" uuid NOT NULL,
	"code" varchar(100) NOT NULL,
	"qr_token" text NOT NULL,
	"status" "sub_event_pass_status_enum" DEFAULT 'active' NOT NULL,
	"scan_count" integer DEFAULT 0 NOT NULL,
	"used_at" timestamp,
	"last_scanned_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sub_event_scan_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pass_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"sub_event_id" uuid NOT NULL,
	"scanned_by_user_id" integer,
	"scanned_at" timestamp DEFAULT now() NOT NULL,
	"status" "scan_log_status_enum" NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_sub_events" ADD CONSTRAINT "event_sub_events_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sub_events" ADD CONSTRAINT "registration_sub_events_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sub_events" ADD CONSTRAINT "registration_sub_events_sub_event_id_event_sub_events_id_fk" FOREIGN KEY ("sub_event_id") REFERENCES "public"."event_sub_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_passes" ADD CONSTRAINT "sub_event_passes_registration_sub_event_id_registration_sub_events_id_fk" FOREIGN KEY ("registration_sub_event_id") REFERENCES "public"."registration_sub_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_passes" ADD CONSTRAINT "sub_event_passes_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_passes" ADD CONSTRAINT "sub_event_passes_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_passes" ADD CONSTRAINT "sub_event_passes_sub_event_id_event_sub_events_id_fk" FOREIGN KEY ("sub_event_id") REFERENCES "public"."event_sub_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_scan_logs" ADD CONSTRAINT "sub_event_scan_logs_pass_id_sub_event_passes_id_fk" FOREIGN KEY ("pass_id") REFERENCES "public"."sub_event_passes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_scan_logs" ADD CONSTRAINT "sub_event_scan_logs_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_scan_logs" ADD CONSTRAINT "sub_event_scan_logs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_scan_logs" ADD CONSTRAINT "sub_event_scan_logs_sub_event_id_event_sub_events_id_fk" FOREIGN KEY ("sub_event_id") REFERENCES "public"."event_sub_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_event_scan_logs" ADD CONSTRAINT "sub_event_scan_logs_scanned_by_user_id_users_id_fk" FOREIGN KEY ("scanned_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_sub_events_event_idx" ON "event_sub_events" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_sub_events_type_idx" ON "event_sub_events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "event_sub_events_active_idx" ON "event_sub_events" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "registration_sub_events_registration_idx" ON "registration_sub_events" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "registration_sub_events_sub_event_idx" ON "registration_sub_events" USING btree ("sub_event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "registration_sub_events_registration_sub_event_unique" ON "registration_sub_events" USING btree ("registration_id","sub_event_id");--> statement-breakpoint
CREATE INDEX "sub_event_passes_registration_sub_event_idx" ON "sub_event_passes" USING btree ("registration_sub_event_id");--> statement-breakpoint
CREATE INDEX "sub_event_passes_registration_idx" ON "sub_event_passes" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "sub_event_passes_event_idx" ON "sub_event_passes" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "sub_event_passes_sub_event_idx" ON "sub_event_passes" USING btree ("sub_event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sub_event_passes_code_unique" ON "sub_event_passes" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "sub_event_passes_qr_token_unique" ON "sub_event_passes" USING btree ("qr_token");--> statement-breakpoint
CREATE INDEX "sub_event_scan_logs_pass_idx" ON "sub_event_scan_logs" USING btree ("pass_id");--> statement-breakpoint
CREATE INDEX "sub_event_scan_logs_registration_idx" ON "sub_event_scan_logs" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "sub_event_scan_logs_event_idx" ON "sub_event_scan_logs" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "sub_event_scan_logs_sub_event_idx" ON "sub_event_scan_logs" USING btree ("sub_event_id");--> statement-breakpoint
CREATE INDEX "sub_event_scan_logs_scanned_by_idx" ON "sub_event_scan_logs" USING btree ("scanned_by_user_id");