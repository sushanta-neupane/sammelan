import { and, desc, eq, ilike, inArray, type SQL, sql } from "drizzle-orm";
import {
	db,
	eventRegistrations,
	eventSubEvents,
	events,
	registrationSubEvents,
	subEventPasses,
	subEventScanLogs,
	users,
} from "@/db";

export type InsertSubEvent = typeof eventSubEvents.$inferInsert;
export type InsertRegistrationSubEvent =
	typeof registrationSubEvents.$inferInsert;
export type InsertSubEventPass = typeof subEventPasses.$inferInsert;
export type InsertSubEventScanLog = typeof subEventScanLogs.$inferInsert;

export const findEventForSubEvents = async (eventId: string) => {
	const [event] = await db
		.select()
		.from(events)
		.where(eq(events.id, eventId))
		.limit(1);
	return event ?? null;
};

export const findSubEventById = async (subEventId: string) => {
	const [subEvent] = await db
		.select()
		.from(eventSubEvents)
		.where(eq(eventSubEvents.id, subEventId))
		.limit(1);
	return subEvent ?? null;
};

export const listEventSubEvents = async (
	eventId: string,
	filters?: {
		type?: InsertSubEvent["type"];
		isActive?: boolean;
		q?: string;
	},
) => {
	const conditions: SQL[] = [eq(eventSubEvents.eventId, eventId)];

	if (filters?.type) {
		conditions.push(eq(eventSubEvents.type, filters.type));
	}

	if (typeof filters?.isActive === "boolean") {
		conditions.push(eq(eventSubEvents.isActive, filters.isActive));
	}

	if (filters?.q) {
		conditions.push(ilike(eventSubEvents.title, `%${filters.q}%`));
	}

	return db
		.select({
			subEvent: eventSubEvents,
			assignedCount:
				sql<number>`coalesce(sum(${registrationSubEvents.quantity}), 0)`.mapWith(
					Number,
				),
		})
		.from(eventSubEvents)
		.leftJoin(
			registrationSubEvents,
			eq(eventSubEvents.id, registrationSubEvents.subEventId),
		)
		.where(and(...conditions))
		.groupBy(eventSubEvents.id)
		.orderBy(desc(eventSubEvents.createdAt));
};

export const createSubEventRecord = async (data: InsertSubEvent) => {
	const [subEvent] = await db.insert(eventSubEvents).values(data).returning();
	return subEvent;
};

export const updateSubEventRecord = async (
	subEventId: string,
	data: Partial<InsertSubEvent>,
) => {
	const [subEvent] = await db
		.update(eventSubEvents)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(eventSubEvents.id, subEventId))
		.returning();

	return subEvent ?? null;
};

export const findRegistrationById = async (registrationId: string) => {
	const [registration] = await db
		.select({
			registration: eventRegistrations,
			user: {
				id: users.id,
				name: users.name,
				email: users.email,
			},
		})
		.from(eventRegistrations)
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.where(eq(eventRegistrations.id, registrationId))
		.limit(1);

	return registration ?? null;
};

export const findRegistrationSubEventsByRegistrationId = async (
	registrationId: string,
) => {
	return db
		.select({
			registrationSubEvent: registrationSubEvents,
			subEvent: eventSubEvents,
			pass: subEventPasses,
		})
		.from(registrationSubEvents)
		.innerJoin(
			eventSubEvents,
			eq(registrationSubEvents.subEventId, eventSubEvents.id),
		)
		.leftJoin(
			subEventPasses,
			eq(registrationSubEvents.id, subEventPasses.registrationSubEventId),
		)
		.where(eq(registrationSubEvents.registrationId, registrationId))
		.orderBy(desc(registrationSubEvents.createdAt));
};

export const findRegistrationSubEventsBySubEventIds = async (
	registrationId: string,
	subEventIds: string[],
) => {
	if (subEventIds.length === 0) return [];

	return db
		.select()
		.from(registrationSubEvents)
		.where(
			and(
				eq(registrationSubEvents.registrationId, registrationId),
				inArray(registrationSubEvents.subEventId, subEventIds),
			),
		);
};

export const upsertRegistrationSubEvent = async (
	data: InsertRegistrationSubEvent,
) => {
	const [registrationSubEvent] = await db
		.insert(registrationSubEvents)
		.values(data)
		.onConflictDoUpdate({
			target: [
				registrationSubEvents.registrationId,
				registrationSubEvents.subEventId,
			],
			set: {
				quantity: data.quantity,
				status: data.status,
				assignedAt: data.assignedAt,
				updatedAt: new Date(),
			},
		})
		.returning();

	return registrationSubEvent;
};

export const findSubEventPassByRegistrationSubEventId = async (
	registrationSubEventId: string,
) => {
	const [pass] = await db
		.select()
		.from(subEventPasses)
		.where(eq(subEventPasses.registrationSubEventId, registrationSubEventId))
		.limit(1);

	return pass ?? null;
};

export const findSubEventPassById = async (passId: string) => {
	const [row] = await db
		.select({
			pass: subEventPasses,
			registration: eventRegistrations,
		})
		.from(subEventPasses)
		.innerJoin(
			eventRegistrations,
			eq(subEventPasses.registrationId, eventRegistrations.id),
		)
		.where(eq(subEventPasses.id, passId))
		.limit(1);

	return row ?? null;
};

export const findSubEventPassByCode = async (code: string) => {
	const [pass] = await db
		.select()
		.from(subEventPasses)
		.where(eq(subEventPasses.code, code))
		.limit(1);

	return pass ?? null;
};

export const createSubEventPassRecord = async (data: InsertSubEventPass) => {
	const [pass] = await db.insert(subEventPasses).values(data).returning();
	return pass;
};

export const updateSubEventPassRecord = async (
	passId: string,
	data: Partial<InsertSubEventPass>,
) => {
	const [pass] = await db
		.update(subEventPasses)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(subEventPasses.id, passId))
		.returning();
	return pass ?? null;
};

export const findSubEventPassByQrToken = async (qrToken: string) => {
	const [row] = await db
		.select({
			pass: subEventPasses,
			subEvent: eventSubEvents,
			registration: eventRegistrations,
			user: {
				id: users.id,
				name: users.name,
				email: users.email,
			},
		})
		.from(subEventPasses)
		.innerJoin(eventSubEvents, eq(subEventPasses.subEventId, eventSubEvents.id))
		.innerJoin(
			eventRegistrations,
			eq(subEventPasses.registrationId, eventRegistrations.id),
		)
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.where(eq(subEventPasses.qrToken, qrToken))
		.limit(1);

	return row ?? null;
};

export const createSubEventScanLogRecord = async (
	data: InsertSubEventScanLog,
) => {
	const [scanLog] = await db.insert(subEventScanLogs).values(data).returning();
	return scanLog;
};
