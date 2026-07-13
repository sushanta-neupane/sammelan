import { and, count, desc, eq } from "drizzle-orm";
import { db, events, subscriptionPayments, users } from "@/db";

export const findUserPlan = async (userId: number) => {
	const result = await db
		.select({
			id: users.id,
			plan: users.plan,
			planExpiresAt: users.planExpiresAt,
		})
		.from(users)
		.where(eq(users.id, userId))
		.limit(1);

	return result[0] ?? null;
};

export const countActiveEventsByOrganizer = async (organizerId: number) => {
	const result = await db
		.select({ value: count() })
		.from(events)
		.where(
			and(eq(events.organizerId, organizerId), eq(events.isActive, true)),
		);

	return Number(result[0]?.value ?? 0);
};

export const insertSubscriptionPayment = async (
	data: typeof subscriptionPayments.$inferInsert,
) => {
	const [row] = await db.insert(subscriptionPayments).values(data).returning();
	return row;
};

export const findSubscriptionPaymentById = async (paymentId: string) => {
	const result = await db
		.select()
		.from(subscriptionPayments)
		.where(eq(subscriptionPayments.id, paymentId))
		.limit(1);

	return result[0] ?? null;
};

export const findSubscriptionPaymentByTransactionUuid = async (
	transactionUuid: string,
) => {
	const result = await db
		.select()
		.from(subscriptionPayments)
		.where(eq(subscriptionPayments.transactionUuid, transactionUuid))
		.limit(1);

	return result[0] ?? null;
};

export const updateSubscriptionPayment = async (
	paymentId: string,
	data: Partial<typeof subscriptionPayments.$inferInsert>,
) => {
	return db
		.update(subscriptionPayments)
		.set({ ...data, updatedAt: new Date() })
		.where(eq(subscriptionPayments.id, paymentId))
		.returning();
};

export const updateUserPlan = async (
	userId: number,
	data: { plan: "free" | "premium"; planExpiresAt: Date | null },
) => {
	return db
		.update(users)
		.set({ ...data, updatedAt: new Date() })
		.where(eq(users.id, userId))
		.returning();
};

export const listUserSubscriptionPayments = async (userId: number) => {
	return db
		.select()
		.from(subscriptionPayments)
		.where(eq(subscriptionPayments.userId, userId))
		.orderBy(desc(subscriptionPayments.createdAt));
};
