CREATE TYPE "public"."event_collaborator_role_enum" AS ENUM('manager', 'checkin_staff', 'viewer');--> statement-breakpoint
CREATE TABLE "event_collaborators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" integer NOT NULL,
	"invited_by" integer,
	"role" "event_collaborator_role_enum" DEFAULT 'viewer' NOT NULL,
	"can_view_event" boolean DEFAULT true NOT NULL,
	"can_edit_event" boolean DEFAULT false NOT NULL,
	"can_view_registrations" boolean DEFAULT false NOT NULL,
	"can_manage_registrations" boolean DEFAULT false NOT NULL,
	"can_check_in" boolean DEFAULT false NOT NULL,
	"can_view_scan_logs" boolean DEFAULT false NOT NULL,
	"can_manage_collaborators" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_collaborators" ADD CONSTRAINT "event_collaborators_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_collaborators" ADD CONSTRAINT "event_collaborators_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_collaborators" ADD CONSTRAINT "event_collaborators_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_collaborators_event_idx" ON "event_collaborators" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_collaborators_user_idx" ON "event_collaborators" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_collaborators_event_user_unique" ON "event_collaborators" USING btree ("event_id","user_id");