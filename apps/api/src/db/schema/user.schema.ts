import { pgEnum } from 'drizzle-orm/pg-core';
import { pgTable, serial, text, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { USER_ROLES, AUTH_PROVIDERS } from "@/common/constants/user";

export const roleEnum = pgEnum("role_enum", USER_ROLES);
export const providerEnum = pgEnum("provider_enum", AUTH_PROVIDERS);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),

  // Basic login
  email: varchar("email", { length: 255 }).unique().notNull(), 
  password: text("password"),          // nullable for social-only users

  // Social login
  // Social login & Provider
  social_id: varchar("social_id", { length: 255 }).unique(),
  provider: providerEnum("provider").notNull().default("email"),
  role: roleEnum("role").notNull().default("user"),
  // Profile info
  name: varchar("name", { length: 255 }),
  avatar_url: text("avatar_url"),

  // Timestamps
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
  last_login: timestamp("last_login"),

  // Account status
  is_verified: boolean("is_verified").notNull().default(false),

  // Soft delete
  is_active: boolean("is_active").notNull().default(true),
});
