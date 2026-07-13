CREATE TYPE "public"."scan_log_status_enum" AS ENUM('success', 'duplicate', 'invalid');--> statement-breakpoint
CREATE TYPE "public"."ticket_check_in_status_enum" AS ENUM('not_checked_in', 'checked_in', 'invalid');--> statement-breakpoint
CREATE TYPE "public"."ticket_type_enum" AS ENUM('general', 'vip', 'student', 'staff');--> statement-breakpoint
CREATE TABLE "event_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"ticket_type" "ticket_type_enum" DEFAULT 'general' NOT NULL,
	"ticket_code" varchar(100) NOT NULL,
	"qr_token" varchar(255) NOT NULL,
	"attendee_name" varchar(255),
	"attendee_email" varchar(255),
	"status" "ticket_status_enum" DEFAULT 'active' NOT NULL,
	"check_in_status" "ticket_check_in_status_enum" DEFAULT 'not_checked_in' NOT NULL,
	"scan_count" integer DEFAULT 0 NOT NULL,
	"checked_in_at" timestamp,
	"last_scanned_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registration_scan_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"scanned_by_user_id" integer,
	"scanned_at" timestamp DEFAULT now() NOT NULL,
	"status" "scan_log_status_enum" NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_tickets" ADD CONSTRAINT "event_tickets_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_tickets" ADD CONSTRAINT "event_tickets_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_scan_logs" ADD CONSTRAINT "registration_scan_logs_ticket_id_event_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."event_tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_scan_logs" ADD CONSTRAINT "registration_scan_logs_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_scan_logs" ADD CONSTRAINT "registration_scan_logs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_scan_logs" ADD CONSTRAINT "registration_scan_logs_scanned_by_user_id_users_id_fk" FOREIGN KEY ("scanned_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_tickets_registration_idx" ON "event_tickets" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "event_tickets_event_idx" ON "event_tickets" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_tickets_qr_token_idx" ON "event_tickets" USING btree ("qr_token");--> statement-breakpoint
CREATE INDEX "event_tickets_ticket_code_idx" ON "event_tickets" USING btree ("ticket_code");--> statement-breakpoint
CREATE UNIQUE INDEX "event_tickets_qr_token_unique" ON "event_tickets" USING btree ("qr_token");--> statement-breakpoint
CREATE UNIQUE INDEX "event_tickets_ticket_code_unique" ON "event_tickets" USING btree ("ticket_code");--> statement-breakpoint
CREATE INDEX "registration_scan_logs_ticket_idx" ON "registration_scan_logs" USING btree ("ticket_id");--> statement-breakpoint
CREATE INDEX "registration_scan_logs_registration_idx" ON "registration_scan_logs" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "registration_scan_logs_event_idx" ON "registration_scan_logs" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "registration_scan_logs_scanned_by_idx" ON "registration_scan_logs" USING btree ("scanned_by_user_id");--> statement-breakpoint
DROP TYPE "public"."order_status_enum";