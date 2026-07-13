import { and, eq } from "drizzle-orm";
import type { AuthProvider } from "@/common/constants/user";
import { db, users } from "@/db";

type InsertUser = typeof users.$inferInsert;

export const insertUser = async (data: InsertUser) => {
	return db.insert(users).values(data).returning();
};

export const findUserByEmail = async (email: string) => {
	const result = await db
		.select()
		.from(users)
		.where(eq(users.email, email))
		.limit(1);
	return result[0] || null;
};

export const findUserBySocialId = async (
	provider: AuthProvider,
	id: string,
) => {
	const result = await db
		.select()
		.from(users)
		.where(and(eq(users.socialId, id), eq(users.provider, provider)))
		.limit(1);
	return result[0] || null;
};

export const findUserById = async (id: number) => {
	const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
	return result[0] || null;
};

export const findAllUsers = async () => {
	return db
		.select({
			id: users.id,
			email: users.email,
			socialId: users.socialId,
			provider: users.provider,
			role: users.role,
			name: users.name,
			avatarUrl: users.avatarUrl,
			createdAt: users.createdAt,
			updatedAt: users.updatedAt,
			lastLogin: users.lastLogin,
			isVerified: users.isVerified,
			isActive: users.isActive,
		})
		.from(users)
		.orderBy(users.createdAt);
};

export const findPublicUserById = async (userId: number) => {
	const result = await db
		.select({
			id: users.id,
			email: users.email,
			socialId: users.socialId,
			provider: users.provider,
			role: users.role,
			name: users.name,
			avatarUrl: users.avatarUrl,
			createdAt: users.createdAt,
			updatedAt: users.updatedAt,
			lastLogin: users.lastLogin,
			isVerified: users.isVerified,
			isActive: users.isActive,
		})
		.from(users)
		.where(eq(users.id, userId))
		.limit(1);
	return result[0] || null;
};

export const updateLastLogin = async (userId: number) => {
	return db
		.update(users)
		.set({ lastLogin: new Date() })
		.where(eq(users.id, userId));
};

export const updateUser = async (userId: number, data: Partial<InsertUser>) => {
	return db
		.update(users)
		.set({ ...data, updatedAt: new Date() })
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
		avatarUrl: data.avatar_url,
		isVerified: true,
		role: "user",
		isActive: true,
		socialId: data.providerId,
		provider: data.provider,
	});
};

export const verifyUserEmail = async (email: string) => {
	return db
		.update(users)
		.set({
			isVerified: true,
			emailOtpHash: null,
			emailOtpExpiresAt: null,
			updatedAt: new Date(),
		})
		.where(eq(users.email, email))
		.returning();
};

export const setEmailOtp = async (
	userId: number,
	otpHash: string,
	otpExpiresAt: Date,
) => {
	return db
		.update(users)
		.set({
			emailOtpHash: otpHash,
			emailOtpExpiresAt: otpExpiresAt,
			updatedAt: new Date(),
		})
		.where(eq(users.id, userId))
		.returning();
};
