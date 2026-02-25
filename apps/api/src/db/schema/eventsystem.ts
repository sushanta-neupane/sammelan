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
  json,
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
     thumbnail: text("thumbnail"),     
    coverImage: text("cover_image"),
      meta: json("meta").$type<{
      tags?: string[];
      seoTitle?: string;
      seoDescription?: string;
    }>(),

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
