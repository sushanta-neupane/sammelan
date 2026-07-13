import {
	boolean,
	index,
	integer,
	json,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { AUTH_PROVIDERS, USER_ROLES } from "@/common/constants/user";

/* ======================================================
   ENUMS
====================================================== */

export const roleEnum = pgEnum("role_enum", USER_ROLES);
export const providerEnum = pgEnum("provider_enum", AUTH_PROVIDERS);

export const userPlanEnum = pgEnum("user_plan_enum", ["free", "premium"]);

export const subscriptionPaymentStatusEnum = pgEnum(
	"subscription_payment_status_enum",
	["initiated", "pending", "completed", "failed", "cancelled"],
);

export const eventStatusEnum = pgEnum("event_status_enum", [
	"draft",
	"published",
	"cancelled",
	"completed",
]);

/* ======================================================
   USERS
====================================================== */

export const users = pgTable(
	"users",
	{
		id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

		email: varchar("email", { length: 255 }).notNull(),
		password: text("password"),

		socialId: varchar("social_id", { length: 255 }),
		provider: providerEnum("provider").notNull().default("email"),
		role: roleEnum("role").notNull().default("user"),

		name: varchar("name", { length: 255 }),
		avatarUrl: text("avatar_url"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
		lastLogin: timestamp("last_login"),
		emailOtpHash: text("email_otp_hash"),
		emailOtpExpiresAt: timestamp("email_otp_expires_at"),

		isVerified: boolean("is_verified").default(false).notNull(),
		isActive: boolean("is_active").default(true).notNull(),

		plan: userPlanEnum("plan").notNull().default("free"),
		planExpiresAt: timestamp("plan_expires_at"),
	},
	(table) => [
		uniqueIndex("users_email_idx").on(table.email),
		uniqueIndex("users_social_provider_idx").on(table.socialId, table.provider),
	],
);

export const subscriptionPayments = pgTable(
	"subscription_payments",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		userId: integer("user_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		plan: userPlanEnum("plan").notNull(),
		status: subscriptionPaymentStatusEnum("status")
			.default("initiated")
			.notNull(),

		amount: integer("amount").notNull(),
		currency: varchar("currency", { length: 10 }).default("NPR").notNull(),
		durationDays: integer("duration_days").notNull(),

		transactionUuid: varchar("transaction_uuid", { length: 120 }).notNull(),
		transactionCode: varchar("transaction_code", { length: 120 }),
		providerReference: varchar("provider_reference", { length: 120 }),

		paidAt: timestamp("paid_at"),
		activatedUntil: timestamp("activated_until"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("subscription_payments_user_idx").on(table.userId),
		index("subscription_payments_status_idx").on(table.status),
		uniqueIndex("subscription_payments_transaction_uuid_unique").on(
			table.transactionUuid,
		),
	],
);

/* ======================================================
   EVENTS
====================================================== */

export const events = pgTable(
	"events",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		organizerId: integer("organizer_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		title: varchar("title", { length: 255 }).notNull(),
		description: text("description"),

		location: varchar("location", { length: 255 }),
		startAt: timestamp("start_at").notNull(),
		endAt: timestamp("end_at").notNull(),
		thumbnail: text("thumbnail"),
		coverImage: text("cover_image"),
		meta: json("meta").$type<{
			tags?: string[];
			seoTitle?: string;
			seoDescription?: string;
			eventType?: "online" | "offline";
			platform?: string;
			meetingUrl?: string;
			meetingPasscode?: string;
			meetingNotes?: string;
			latitude?: number;
			longitude?: number;
			locationLabel?: string;
			entryMode?: "single_use" | "multi_use";
		}>(),

		registrationStartsAt: timestamp("registration_starts_at"),
		registrationEndsAt: timestamp("registration_ends_at"),
		maxAttendees: integer("max_attendees"),
		isPaid: boolean("is_paid").default(false).notNull(),
		price: integer("price").default(0).notNull(),
		requiresApproval: boolean("requires_approval").default(false).notNull(),
		isRegistrationOpen: boolean("is_registration_open").default(true).notNull(),

		status: eventStatusEnum("status").default("draft").notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),

		isActive: boolean("is_active").default(true).notNull(),
	},
	(table) => [
		index("events_organizer_idx").on(table.organizerId),
		index("events_status_idx").on(table.status),
	],
);

export const eventWishlists = pgTable(
	"event_wishlists",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		userId: integer("user_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_wishlists_event_idx").on(table.eventId),
		index("event_wishlists_user_idx").on(table.userId),
		uniqueIndex("event_wishlists_event_user_unique").on(
			table.eventId,
			table.userId,
		),
	],
);

export const registrationStatusEnum = pgEnum("registration_status_enum", [
	"pending",
	"confirmed",
	"cancelled",
	"checked_in",
]);

export const paymentMethodEnum = pgEnum("payment_method_enum", [
	"esewa",
	"pay_at_event",
]);

export const paymentStatusEnum = pgEnum("payment_status_enum", [
	"initiated",
	"pending",
	"completed",
	"failed",
	"cancelled",
]);

export const registrationQuestionTypeEnum = pgEnum(
	"registration_question_type_enum",
	[
		"text",
		"textarea",
		"number",
		"email",
		"phone",
		"select",
		"radio",
		"checkbox",
		"date",
	],
);

export const subEventTypeEnum = pgEnum("sub_event_type_enum", [
	"food",
	"parking",
	"session",
	"addon",
	"other",
]);

export const subEventScanModeEnum = pgEnum("sub_event_scan_mode_enum", [
	"single_use",
	"multi_use",
]);

export const registrationSubEventStatusEnum = pgEnum(
	"registration_sub_event_status_enum",
	["selected", "confirmed", "cancelled", "used"],
);

export const subEventPassStatusEnum = pgEnum("sub_event_pass_status_enum", [
	"active",
	"used",
	"cancelled",
	"expired",
]);

export const eventRegistrations = pgTable(
	"event_registrations",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		userId: integer("user_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		status: registrationStatusEnum("status").default("pending").notNull(),

		qrCode: text("qr_code").unique(),
		registeredAt: timestamp("registered_at").defaultNow().notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_registrations_event_idx").on(table.eventId),
		index("event_registrations_user_idx").on(table.userId),
		uniqueIndex("event_registrations_event_user_unique").on(
			table.eventId,
			table.userId,
		),
	],
);

export const eventRegistrationQuestions = pgTable(
	"event_registration_questions",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		question: text("question").notNull(),
		description: text("description"),

		type: registrationQuestionTypeEnum("type").notNull().default("text"),
		isRequired: boolean("is_required").default(false).notNull(),
		sortOrder: integer("sort_order").default(0).notNull(),

		options: json("options").$type<string[]>(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_registration_questions_event_idx").on(table.eventId),
	],
);

export const eventPayments = pgTable(
	"event_payments",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		registrationId: uuid("registration_id").references(
			() => eventRegistrations.id,
			{
				onDelete: "set null",
			},
		),

		userId: integer("user_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		method: paymentMethodEnum("method").notNull(),
		status: paymentStatusEnum("status").default("initiated").notNull(),
		amount: integer("amount").notNull(),
		currency: varchar("currency", { length: 10 }).default("NPR").notNull(),
		transactionUuid: varchar("transaction_uuid", { length: 120 }).notNull(),
		transactionCode: varchar("transaction_code", { length: 120 }),
		providerReference: varchar("provider_reference", { length: 120 }),
		meta: json("meta").$type<{
			eventAmount?: number;
			subEventAmount?: number;
			selectedSubEventIds?: string[];
		}>(),
		paidAt: timestamp("paid_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_payments_event_idx").on(table.eventId),
		index("event_payments_registration_idx").on(table.registrationId),
		index("event_payments_user_idx").on(table.userId),
		index("event_payments_status_idx").on(table.status),
		uniqueIndex("event_payments_transaction_uuid_unique").on(
			table.transactionUuid,
		),
	],
);

export const eventRegistrationAnswers = pgTable(
	"event_registration_answers",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		questionId: uuid("question_id")
			.references(() => eventRegistrationQuestions.id, { onDelete: "cascade" })
			.notNull(),

		answerText: text("answer_text"),
		answerJson: json("answer_json").$type<string[] | number | boolean | null>(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_registration_answers_registration_idx").on(
			table.registrationId,
		),
		index("event_registration_answers_question_idx").on(table.questionId),
		uniqueIndex("event_registration_answers_registration_question_unique").on(
			table.registrationId,
			table.questionId,
		),
	],
);

export const eventSubEvents = pgTable(
	"event_sub_events",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		title: varchar("title", { length: 255 }).notNull(),
		description: text("description"),
		type: subEventTypeEnum("type").default("addon").notNull(),
		scanMode: subEventScanModeEnum("scan_mode").default("single_use").notNull(),
		price: integer("price").default(0).notNull(),
		capacity: integer("capacity"),
		maxPerRegistration: integer("max_per_registration").default(1).notNull(),
		startsAt: timestamp("starts_at"),
		endsAt: timestamp("ends_at"),
		isRequired: boolean("is_required").default(false).notNull(),
		isActive: boolean("is_active").default(true).notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_sub_events_event_idx").on(table.eventId),
		index("event_sub_events_type_idx").on(table.type),
		index("event_sub_events_active_idx").on(table.isActive),
	],
);

export const registrationSubEvents = pgTable(
	"registration_sub_events",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		subEventId: uuid("sub_event_id")
			.references(() => eventSubEvents.id, { onDelete: "cascade" })
			.notNull(),

		quantity: integer("quantity").default(1).notNull(),
		status: registrationSubEventStatusEnum("status")
			.default("selected")
			.notNull(),
		assignedAt: timestamp("assigned_at").defaultNow().notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("registration_sub_events_registration_idx").on(table.registrationId),
		index("registration_sub_events_sub_event_idx").on(table.subEventId),
		uniqueIndex("registration_sub_events_registration_sub_event_unique").on(
			table.registrationId,
			table.subEventId,
		),
	],
);

export const subEventPasses = pgTable(
	"sub_event_passes",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		registrationSubEventId: uuid("registration_sub_event_id")
			.references(() => registrationSubEvents.id, { onDelete: "cascade" })
			.notNull(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		subEventId: uuid("sub_event_id")
			.references(() => eventSubEvents.id, { onDelete: "cascade" })
			.notNull(),

		code: varchar("code", { length: 100 }).notNull(),
		qrToken: text("qr_token").notNull(),
		status: subEventPassStatusEnum("status").default("active").notNull(),
		scanCount: integer("scan_count").default(0).notNull(),
		usedAt: timestamp("used_at"),
		lastScannedAt: timestamp("last_scanned_at"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("sub_event_passes_registration_sub_event_idx").on(
			table.registrationSubEventId,
		),
		index("sub_event_passes_registration_idx").on(table.registrationId),
		index("sub_event_passes_event_idx").on(table.eventId),
		index("sub_event_passes_sub_event_idx").on(table.subEventId),
		uniqueIndex("sub_event_passes_code_unique").on(table.code),
		uniqueIndex("sub_event_passes_qr_token_unique").on(table.qrToken),
	],
);

export const scanLogStatusEnum = pgEnum("scan_log_status_enum", [
	"success",
	"duplicate",
	"invalid",
]);

export const subEventScanLogs = pgTable(
	"sub_event_scan_logs",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		passId: uuid("pass_id")
			.references(() => subEventPasses.id, { onDelete: "cascade" })
			.notNull(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		subEventId: uuid("sub_event_id")
			.references(() => eventSubEvents.id, { onDelete: "cascade" })
			.notNull(),

		scannedByUserId: integer("scanned_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),

		scannedAt: timestamp("scanned_at").defaultNow().notNull(),
		status: scanLogStatusEnum("status").notNull(),
		note: text("note"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("sub_event_scan_logs_pass_idx").on(table.passId),
		index("sub_event_scan_logs_registration_idx").on(table.registrationId),
		index("sub_event_scan_logs_event_idx").on(table.eventId),
		index("sub_event_scan_logs_sub_event_idx").on(table.subEventId),
		index("sub_event_scan_logs_scanned_by_idx").on(table.scannedByUserId),
	],
);

export const ticketStatusEnum = pgEnum("ticket_status_enum", [
	"active",
	"used",
	"cancelled",
	"expired",
	"refunded",
]);

export const ticketTypeEnum = pgEnum("ticket_type_enum", [
	"general",
	"vip",
	"student",
	"staff",
]);

export const ticketCheckInStatusEnum = pgEnum("ticket_check_in_status_enum", [
	"not_checked_in",
	"checked_in",
	"invalid",
]);

export const eventTickets = pgTable(
	"event_tickets",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		ticketType: ticketTypeEnum("ticket_type").default("general").notNull(),
		ticketCode: varchar("ticket_code", { length: 100 }).notNull(),
		qrToken: text("qr_token").notNull(),

		attendeeName: varchar("attendee_name", { length: 255 }),
		attendeeEmail: varchar("attendee_email", { length: 255 }),

		status: ticketStatusEnum("status").default("active").notNull(),
		checkInStatus: ticketCheckInStatusEnum("check_in_status")
			.default("not_checked_in")
			.notNull(),

		scanCount: integer("scan_count").default(0).notNull(),
		checkedInAt: timestamp("checked_in_at"),
		lastScannedAt: timestamp("last_scanned_at"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_tickets_registration_idx").on(table.registrationId),
		index("event_tickets_event_idx").on(table.eventId),
		index("event_tickets_qr_token_idx").on(table.qrToken),
		index("event_tickets_ticket_code_idx").on(table.ticketCode),
		uniqueIndex("event_tickets_qr_token_unique").on(table.qrToken),
		uniqueIndex("event_tickets_ticket_code_unique").on(table.ticketCode),
	],
);

export const registrationScanLogs = pgTable(
	"registration_scan_logs",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		ticketId: uuid("ticket_id")
			.references(() => eventTickets.id, { onDelete: "cascade" })
			.notNull(),

		registrationId: uuid("registration_id")
			.references(() => eventRegistrations.id, { onDelete: "cascade" })
			.notNull(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		scannedByUserId: integer("scanned_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),

		scannedAt: timestamp("scanned_at").defaultNow().notNull(),
		status: scanLogStatusEnum("status").notNull(),
		note: text("note"),

		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("registration_scan_logs_ticket_idx").on(table.ticketId),
		index("registration_scan_logs_registration_idx").on(table.registrationId),
		index("registration_scan_logs_event_idx").on(table.eventId),
		index("registration_scan_logs_scanned_by_idx").on(table.scannedByUserId),
	],
);

export const eventCollaboratorRoleEnum = pgEnum(
	"event_collaborator_role_enum",
	["manager", "checkin_staff", "viewer"],
);

export const eventCollaboratorStatusEnum = pgEnum(
	"event_collaborator_status_enum",
	["verified", "pending"],
);

export const eventCollaborators = pgTable(
	"event_collaborators",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		eventId: uuid("event_id")
			.references(() => events.id, { onDelete: "cascade" })
			.notNull(),

		userId: integer("user_id")
			.references(() => users.id, { onDelete: "cascade" })
			.notNull(),

		invitedBy: integer("invited_by").references(() => users.id, {
			onDelete: "set null",
		}),

		role: eventCollaboratorRoleEnum("role").default("viewer").notNull(),
		status: eventCollaboratorStatusEnum("status").default("pending").notNull(),

		canViewEvent: boolean("can_view_event").default(true).notNull(),
		canEditEvent: boolean("can_edit_event").default(false).notNull(),
		canViewRegistrations: boolean("can_view_registrations")
			.default(false)
			.notNull(),
		canManageRegistrations: boolean("can_manage_registrations")
			.default(false)
			.notNull(),
		canCheckIn: boolean("can_check_in").default(false).notNull(),
		canViewScanLogs: boolean("can_view_scan_logs").default(false).notNull(),
		canManageCollaborators: boolean("can_manage_collaborators")
			.default(false)
			.notNull(),

		isActive: boolean("is_active").default(true).notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		index("event_collaborators_event_idx").on(table.eventId),
		index("event_collaborators_user_idx").on(table.userId),
		uniqueIndex("event_collaborators_event_user_unique").on(
			table.eventId,
			table.userId,
		),
	],
);
