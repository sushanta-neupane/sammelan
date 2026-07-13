CREATE TABLE "event_wishlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_wishlists" ADD CONSTRAINT "event_wishlists_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_wishlists" ADD CONSTRAINT "event_wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_wishlists_event_idx" ON "event_wishlists" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_wishlists_user_idx" ON "event_wishlists" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_wishlists_event_user_unique" ON "event_wishlists" USING btree ("event_id","user_id");--> statement-breakpoint
ALTER TABLE "event_registrations" DROP COLUMN "is_wishlisted";