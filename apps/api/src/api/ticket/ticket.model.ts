import { eq } from "drizzle-orm";
import {
	db,
	eventRegistrations,
	events,
	eventTickets,
	registrationScanLogs,
	users,
} from "@/db";

export type InsertTicket = typeof eventTickets.$inferInsert;
export type SelectTicket = typeof eventTickets.$inferSelect;
export type InsertRegistrationScanLog =
	typeof registrationScanLogs.$inferInsert;

/* ======================================================
   CREATE
====================================================== */

export const insertTicket = async (data: InsertTicket) => {
	return db.insert(eventTickets).values(data).returning();
};

/* ======================================================
   READ
====================================================== */

export const findTicketByQrToken = async (qrToken: string) => {
	const result = await db
		.select({
			ticket: eventTickets,
			event: {
				id: events.id,
				title: events.title,
				organizerId: events.organizerId,
				meta: events.meta,
			},
			registration: {
				id: eventRegistrations.id,
				userId: eventRegistrations.userId,
				userName: users.name,
				userEmail: users.email,
				status: eventRegistrations.status,
			},
		})
		.from(eventTickets)
		.innerJoin(
			eventRegistrations,
			eq(eventTickets.registrationId, eventRegistrations.id),
		)
		.innerJoin(events, eq(eventTickets.eventId, events.id))
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.where(eq(eventTickets.qrToken, qrToken))
		.limit(1);

	return result[0] || null;
};

export const findTicketById = async (id: string) => {
	const result = await db
		.select()
		.from(eventTickets)
		.where(eq(eventTickets.id, id))
		.limit(1);

	return result[0] || null;
};

export const findTicketWithRegistrationById = async (id: string) => {
	const result = await db
		.select({
			ticket: eventTickets,
			registration: eventRegistrations,
		})
		.from(eventTickets)
		.innerJoin(
			eventRegistrations,
			eq(eventTickets.registrationId, eventRegistrations.id),
		)
		.where(eq(eventTickets.id, id))
		.limit(1);

	return result[0] || null;
};

/* ======================================================
   UPDATE
====================================================== */

export const updateTicket = async (id: string, data: Partial<InsertTicket>) => {
	return db
		.update(eventTickets)
		.set({ ...data, updatedAt: new Date() })
		.where(eq(eventTickets.id, id))
		.returning();
};

export const updateTicketCheckIn = async (
	id: string,
	checkInStatus: "checked_in" | "not_checked_in" | "invalid",
	scanCount: number,
) => {
	return db
		.update(eventTickets)
		.set({
			checkInStatus,
			scanCount,
			checkedInAt: checkInStatus === "checked_in" ? new Date() : null,
			lastScannedAt: new Date(),
			updatedAt: new Date(),
		})
		.where(eq(eventTickets.id, id))
		.returning();
};

/* ======================================================
   SCAN LOG
====================================================== */

export const createRegistrationScanLog = async (
	data: InsertRegistrationScanLog,
) => {
	return db.insert(registrationScanLogs).values(data).returning();
};
