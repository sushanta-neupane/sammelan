import { db, users } from "@/db";
import { eq, and } from "drizzle-orm";
import { AuthProvider } from "@/common/constants/user";

type InsertUser = typeof users.$inferInsert;

export const insertUser = async (data:InsertUser ) => {
  return db.insert(users).values(data).returning();
};

export const findUserByEmail = async (email: string) => {
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0] || null;
};


export const findUserBySocialId = async (
  provider: AuthProvider,
  id: string
) => {
  const result = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.social_id, id),
        eq(users.provider, provider)
      )
    )
    .limit(1);
  return result[0] || null;
};

export const updateLastLogin = async (userId: number) => {
  return db
    .update(users)
    .set({ last_login: new Date() })
    .where(eq(users.id, userId));
};

export const updateUser = async (userId: number, data: Partial<InsertUser>) => {
  return db
    .update(users)
    .set({ ...data, updated_at: new Date() })
    .where(eq(users.id, userId))
    .returning();
};

export const createOAuthUser = async (data: {
  email: string;
  name?: string;
  provider: AuthProvider;
  providerId: string;
  avatar_url?: string;
}) => {
  return insertUser({
    email: data.email,
    name: data.name,
    avatar_url: data.avatar_url,
    is_verified: true,
    role: "user",
    is_active: true,
    social_id: data.providerId,
    provider: data.provider,
  });
};
