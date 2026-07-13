CREATE TYPE "public"."payment_method_enum" AS ENUM('esewa', 'pay_at_event');--> statement-breakpoint
CREATE TYPE "public"."payment_status_enum" AS ENUM('initiated', 'pending', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."subscription_payment_status_enum" AS ENUM('initiated', 'pending', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."user_plan_enum" AS ENUM('free', 'premium');--> statement-breakpoint
CREATE TABLE "event_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"registration_id" uuid,
	"user_id" integer NOT NULL,
	"method" "payment_method_enum" NOT NULL,
	"status" "payment_status_enum" DEFAULT 'initiated' NOT NULL,
	"amount" integer NOT NULL,
	"currency" varchar(10) DEFAULT 'NPR' NOT NULL,
	"transaction_uuid" varchar(120) NOT NULL,
	"transaction_code" varchar(120),
	"provider_reference" varchar(120),
	"meta" json,
	"paid_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" integer NOT NULL,
	"plan" "user_plan_enum" NOT NULL,
	"status" "subscription_payment_status_enum" DEFAULT 'initiated' NOT NULL,
	"amount" integer NOT NULL,
	"currency" varchar(10) DEFAULT 'NPR' NOT NULL,
	"duration_days" integer NOT NULL,
	"transaction_uuid" varchar(120) NOT NULL,
	"transaction_code" varchar(120),
	"provider_reference" varchar(120),
	"paid_at" timestamp,
	"activated_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "is_paid" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "price" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "plan" "user_plan_enum" DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "plan_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "event_payments" ADD CONSTRAINT "event_payments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_payments" ADD CONSTRAINT "event_payments_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_payments" ADD CONSTRAINT "event_payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_payments_event_idx" ON "event_payments" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_payments_registration_idx" ON "event_payments" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "event_payments_user_idx" ON "event_payments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "event_payments_status_idx" ON "event_payments" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "event_payments_transaction_uuid_unique" ON "event_payments" USING btree ("transaction_uuid");--> statement-breakpoint
CREATE INDEX "subscription_payments_user_idx" ON "subscription_payments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subscription_payments_status_idx" ON "subscription_payments" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "subscription_payments_transaction_uuid_unique" ON "subscription_payments" USING btree ("transaction_uuid");