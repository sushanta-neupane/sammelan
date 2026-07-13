import { and, desc, eq } from "drizzle-orm";
import { db, eventPayments, eventRegistrations, users } from "@/db";

export const findPaymentById = async (paymentId: string) => {
	const result = await db
		.select()
		.from(eventPayments)
		.where(eq(eventPayments.id, paymentId))
		.limit(1);

	return result[0] ?? null;
};

export const findPaymentByTransactionUuid = async (transactionUuid: string) => {
	const result = await db
		.select()
		.from(eventPayments)
		.where(eq(eventPayments.transactionUuid, transactionUuid))
		.limit(1);

	return result[0] ?? null;
};

export const findPaymentsByEvent = async (eventId: string) => {
	return db
		.select({
			id: eventPayments.id,
			eventId: eventPayments.eventId,
			registrationId: eventPayments.registrationId,
			userId: eventPayments.userId,
			method: eventPayments.method,
			status: eventPayments.status,
			amount: eventPayments.amount,
			currency: eventPayments.currency,
			transactionUuid: eventPayments.transactionUuid,
			transactionCode: eventPayments.transactionCode,
			providerReference: eventPayments.providerReference,
			meta: eventPayments.meta,
			paidAt: eventPayments.paidAt,
			createdAt: eventPayments.createdAt,
			updatedAt: eventPayments.updatedAt,
			userName: users.name,
			userEmail: users.email,
			registrationStatus: eventRegistrations.status,
		})
		.from(eventPayments)
		.leftJoin(users, eq(eventPayments.userId, users.id))
		.leftJoin(
			eventRegistrations,
			eq(eventPayments.registrationId, eventRegistrations.id),
		)
		.where(eq(eventPayments.eventId, eventId))
		.orderBy(desc(eventPayments.createdAt));
};

export const updatePayment = async (
	paymentId: string,
	data: Partial<typeof eventPayments.$inferInsert>,
) => {
	return db
		.update(eventPayments)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(eventPayments.id, paymentId))
		.returning();
};

export const findPendingPaymentByRegistration = async (
	registrationId: string,
) => {
	const result = await db
		.select()
		.from(eventPayments)
		.where(
			and(
				eq(eventPayments.registrationId, registrationId),
				eq(eventPayments.status, "pending"),
			),
		)
		.limit(1);

	return result[0] ?? null;
};

export const findLatestPaymentByRegistration = async (
	registrationId: string,
) => {
	const result = await db
		.select()
		.from(eventPayments)
		.where(eq(eventPayments.registrationId, registrationId))
		.orderBy(desc(eventPayments.createdAt))
		.limit(1);

	return result[0] ?? null;
};
