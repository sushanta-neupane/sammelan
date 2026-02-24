import { AUTH_PROVIDERS, USER_ROLES } from '@/common/constants/user';
import {
  pgTable,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
  uuid,
  numeric,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ======================================================
   ENUMS
====================================================== */

export const roleEnum = pgEnum("role_enum", USER_ROLES);
export const providerEnum = pgEnum("provider_enum", AUTH_PROVIDERS);

export const eventStatusEnum = pgEnum("event_status_enum", [
  "draft",
  "published",
  "cancelled",
  "completed",
]);

export const ticketStatusEnum = pgEnum("ticket_status_enum", [
  "active",
  "used",
  "cancelled",
  "expired",
  "refunded",
]);

export const orderStatusEnum = pgEnum("order_status_enum", [
  "pending",
  "paid",
  "failed",
  "refunded",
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

    isVerified: boolean("is_verified").default(false).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_social_provider_idx").on(
      table.socialId,
      table.provider
    ),
  ]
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

    status: eventStatusEnum("status").default("draft").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),

    isActive: boolean("is_active").default(true).notNull(),
  },
  (table) => [
    index("events_organizer_idx").on(table.organizerId),
    index("events_status_idx").on(table.status),
  ]
);

/* ======================================================
   TICKET TYPES
====================================================== */

export const ticketTypes = pgTable(
  "ticket_types",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    eventId: uuid("event_id")
      .references(() => events.id, { onDelete: "cascade" })
      .notNull(),

    name: varchar("name", { length: 100 }).notNull(),

    price: numeric("price", { precision: 10, scale: 2 }).notNull(),

    capacity: integer("capacity").notNull(),

    maxPerUser: integer("max_per_user").default(10),

    validFrom: timestamp("valid_from"),
    validUntil: timestamp("valid_until"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("ticket_types_event_idx").on(table.eventId),
  ]
);

/* ======================================================
   ORDERS
====================================================== */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: integer("user_id")
      .references(() => users.id, { onDelete: "set null" }),

    eventId: uuid("event_id")
      .references(() => events.id, { onDelete: "cascade" })
      .notNull(),

    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),

    status: orderStatusEnum("status").default("pending").notNull(),

    paymentReference: varchar("payment_reference", { length: 255 }),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("orders_user_idx").on(table.userId),
    index("orders_event_idx").on(table.eventId),
  ]
);

/* ======================================================
   TICKETS
====================================================== */

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    orderId: uuid("order_id")
      .references(() => orders.id, { onDelete: "cascade" })
      .notNull(),

    ticketTypeId: uuid("ticket_type_id")
      .references(() => ticketTypes.id, { onDelete: "cascade" })
      .notNull(),

    ownerId: integer("owner_id")
      .references(() => users.id, { onDelete: "set null" }),

    qrCode: varchar("qr_code", { length: 255 }).notNull(),

    status: ticketStatusEnum("status").default("active").notNull(),

    maxUses: integer("max_uses").default(1).notNull(),
    usedCount: integer("used_count").default(0).notNull(),

    expiresAt: timestamp("expires_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("tickets_order_idx").on(table.orderId),
    index("tickets_owner_idx").on(table.ownerId),
    uniqueIndex("tickets_qr_idx").on(table.qrCode),
  ]
);

/* ======================================================
   TICKET SCANS
====================================================== */

export const ticketScans = pgTable(
  "ticket_scans",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    ticketId: uuid("ticket_id")
      .references(() => tickets.id, { onDelete: "cascade" })
      .notNull(),

    scannedBy: integer("scanned_by")
      .references(() => users.id, { onDelete: "set null" }),

    scanLocation: varchar("scan_location", { length: 255 }),
    deviceInfo: text("device_info"),

    scannedAt: timestamp("scanned_at").defaultNow().notNull(),
  },
  (table) => [
    index("ticket_scans_ticket_idx").on(table.ticketId),
    index("ticket_scans_user_idx").on(table.scannedBy),
  ]
);