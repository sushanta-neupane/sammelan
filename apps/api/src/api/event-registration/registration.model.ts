import { and, desc, eq } from "drizzle-orm";
import { db, eventRegistrationAnswers, eventRegistrations, events } from "@/db";

export type InsertRegistration = typeof eventRegistrations.$inferInsert;
export type SelectRegistration = typeof eventRegistrations.$inferSelect;
export type InsertAnswer = typeof eventRegistrationAnswers.$inferInsert;
export type SelectAnswer = typeof eventRegistrationAnswers.$inferSelect;

/* ======================================================
   CREATE
====================================================== */

export const insertRegistration = async (data: InsertRegistration) => {
	return db.insert(eventRegistrations).values(data).returning();
};

export const insertAnswers = async (data: InsertAnswer[]) => {
	return db.insert(eventRegistrationAnswers).values(data).returning();
};

/* ======================================================
   READ
====================================================== */

export const findEventById = async (id: string) => {
	const result = await db
		.select()
		.from(events)
		.where(eq(events.id, id))
		.limit(1);

	return result[0] || null;
};

export const findRegistrationById = async (id: string) => {
	const result = await db
		.select()
		.from(eventRegistrations)
		.where(eq(eventRegistrations.id, id))
		.limit(1);

	return result[0] || null;
};

export const findRegistrationByUserAndEvent = async (
	userId: number,
	eventId: string,
) => {
	const result = await db
		.select()
		.from(eventRegistrations)
		.where(
			and(
				eq(eventRegistrations.userId, userId),
				eq(eventRegistrations.eventId, eventId),
			),
		)
		.limit(1);

	return result[0] || null;
};

export const findRegistrationsByUser = async (userId: number) => {
	return db
		.select()
		.from(eventRegistrations)
		.where(eq(eventRegistrations.userId, userId))
		.orderBy(desc(eventRegistrations.createdAt));
};

export const findRegistrationsByEvent = async (eventId: string) => {
	return db
		.select()
		.from(eventRegistrations)
		.where(eq(eventRegistrations.eventId, eventId))
		.orderBy(desc(eventRegistrations.createdAt));
};

/* ======================================================
   UPDATE
====================================================== */

export const updateRegistrationStatus = async (
	id: string,
	status: "pending" | "confirmed" | "cancelled" | "checked_in",
) => {
	return db
		.update(eventRegistrations)
		.set({
			status,
			updatedAt: new Date(),
		})
		.where(eq(eventRegistrations.id, id))
		.returning();
};

export const updateRegistrationQrCode = async (id: string, qrCode: string) => {
	return db
		.update(eventRegistrations)
		.set({
			qrCode,
			updatedAt: new Date(),
		})
		.where(eq(eventRegistrations.id, id))
		.returning();
};
