import type { SQL } from "drizzle-orm";
import {
	and,
	count,
	desc,
	eq,
	exists,
	gt,
	ilike,
	inArray,
	ne,
	or,
	sql,
} from "drizzle-orm";
import {
	calculateNetRevenue,
	calculatePlatformCommission,
	PLATFORM_COMMISSION_RATE,
} from "@/common/constants/revenue";
import {
	createPaginatedResult,
	type PaginationQuery,
} from "@/common/models/pagination";
import {
	db,
	eventCollaborators,
	eventPayments,
	eventRegistrationQuestions,
	eventRegistrations,
	eventSubEvents,
	events,
	eventTickets,
	eventWishlists,
	registrationSubEvents,
	subEventPasses,
	users,
} from "@/db";

const buildExactTagClause = (tag?: string): SQL | undefined => {
	const normalizedTag = tag?.trim();
	if (!normalizedTag) return undefined;

	return sql`exists (
		select 1
		from jsonb_array_elements_text(coalesce((${events.meta})::jsonb -> 'tags', '[]'::jsonb)) as event_tag(value)
		where lower(event_tag.value) = lower(${normalizedTag})
	)`;
};

const buildTagSearchClause = (query?: string): SQL | undefined => {
	const normalizedQuery = query?.trim();
	if (!normalizedQuery) return undefined;

	return sql`exists (
		select 1
		from jsonb_array_elements_text(coalesce((${events.meta})::jsonb -> 'tags', '[]'::jsonb)) as event_tag(value)
		where event_tag.value ilike ${`%${normalizedQuery}%`}
	)`;
};

export type InsertEvent = typeof events.$inferInsert;
export type SelectEvent = typeof events.$inferSelect;

/* ======================================================
   CREATE
====================================================== */

export const insertEvent = async (data: InsertEvent) => {
	return db.insert(events).values(data).returning();
};

import { findCollaborator } from "../collaborator/collaborator.model";

export const findEventById = async (id: string, userId?: number) => {
	const rows = await db
		.select({
			event: events,
			question: eventRegistrationQuestions,
			organizer: {
				id: users.id,
				name: users.name,
				email: users.email,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(events)
		.leftJoin(
			eventRegistrationQuestions,
			eq(events.id, eventRegistrationQuestions.eventId),
		)
		.leftJoin(users, eq(events.organizerId, users.id))
		.where(and(eq(events.id, id), eq(events.isActive, true)))
		.orderBy(eventRegistrationQuestions.sortOrder);

	if (!rows.length) return null;

	const event = rows[0].event;

	// Fetch attendees summary
	const attendeesRows = await db
		.select({
			name: users.name,
			avatarUrl: users.avatarUrl,
		})
		.from(eventRegistrations)
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.where(eq(eventRegistrations.eventId, id))
		.orderBy(desc(eventRegistrations.registeredAt));

	const total = attendeesRows.length;
	const firstThree = attendeesRows.slice(0, 3).map((r) => ({
		name: r.name || "Anonymous",
		avatarUrl: r.avatarUrl,
	}));

	const [{ wishlistTotal } = { wishlistTotal: 0 }] = await db
		.select({
			wishlistTotal: sql<number>`cast(count(*) as integer)`,
		})
		.from(eventWishlists)
		.where(eq(eventWishlists.eventId, id));

	// Fetch current user's collaborator info if requested
	const collaborator = userId ? await findCollaborator(id, userId) : null;

	const subEvents = await db
		.select()
		.from(eventSubEvents)
		.where(eq(eventSubEvents.eventId, id))
		.orderBy(desc(eventSubEvents.createdAt));

	let currentUserRegistration: null | {
		id: string;
		status: string;
		qrCode: string | null;
		registeredAt: Date;
		ticket: {
			id: string | null;
			ticketCode: string | null;
			ticketType: string | null;
			status: string | null;
			checkInStatus: string | null;
			checkedInAt: Date | null;
			qrToken: string | null;
		} | null;
		payment: {
			id: string;
			method: "esewa" | "pay_at_event";
			status: "initiated" | "pending" | "completed" | "failed" | "cancelled";
			amount: number;
			transactionUuid: string;
			transactionCode: string | null;
			paidAt: Date | null;
		} | null;
		subEvents: Array<{
			id: string;
			registrationId: string;
			subEventId: string;
			quantity: number;
			status: string;
			assignedAt: Date;
			createdAt: Date;
			updatedAt: Date;
			subEvent: typeof eventSubEvents.$inferSelect;
			pass: typeof subEventPasses.$inferSelect | null;
		}>;
	} = null;

	if (userId) {
		const [registration] = await db
			.select({
				registration: eventRegistrations,
				ticket: {
					id: eventTickets.id,
					ticketCode: eventTickets.ticketCode,
					ticketType: eventTickets.ticketType,
					status: eventTickets.status,
					checkInStatus: eventTickets.checkInStatus,
					checkedInAt: eventTickets.checkedInAt,
					qrToken: eventTickets.qrToken,
				},
			})
			.from(eventRegistrations)
			.leftJoin(
				eventTickets,
				eq(eventRegistrations.id, eventTickets.registrationId),
			)
			.where(
				and(
					eq(eventRegistrations.eventId, id),
					eq(eventRegistrations.userId, userId),
				),
			)
			.limit(1);

		if (registration) {
			const assignedSubEvents = await db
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
				.where(
					eq(
						registrationSubEvents.registrationId,
						registration.registration.id,
					),
				)
				.orderBy(desc(registrationSubEvents.createdAt));

			const [payment] = await db
				.select({
					id: eventPayments.id,
					method: eventPayments.method,
					status: eventPayments.status,
					amount: eventPayments.amount,
					transactionUuid: eventPayments.transactionUuid,
					transactionCode: eventPayments.transactionCode,
					paidAt: eventPayments.paidAt,
				})
				.from(eventPayments)
				.where(eq(eventPayments.registrationId, registration.registration.id))
				.orderBy(desc(eventPayments.createdAt))
				.limit(1);

			currentUserRegistration = {
				id: registration.registration.id,
				status: registration.registration.status,
				qrCode: registration.registration.qrCode,
				registeredAt: registration.registration.registeredAt,
				ticket: registration.ticket?.id ? registration.ticket : null,
				payment: payment ?? null,
				subEvents: assignedSubEvents.map((row) => ({
					...row.registrationSubEvent,
					subEvent: row.subEvent,
					pass: row.pass,
				})),
			};
		}
	}

	return {
		...event,
		organizer: rows[0].organizer,
		questions: rows
			.map((row) => row.question)
			.filter((question) => question !== null),
		attendees: {
			total,
			firstThree,
		},
		interestedCount: wishlistTotal,
		collaborator,
		subEvents,
		currentUserRegistration,
	};
};

export const findUserEvents = async (userId: number) => {
	return db
		.select()
		.from(events)
		.where(
			and(
				eq(events.isActive, true),
				or(
					eq(events.organizerId, userId),
					exists(
						db
							.select()
							.from(eventCollaborators)
							.where(
								and(
									eq(eventCollaborators.eventId, events.id),
									eq(eventCollaborators.userId, userId),
									eq(eventCollaborators.isActive, true),
								),
							),
					),
				),
			),
		)
		.orderBy(desc(events.createdAt));
};

export const findEventsByOrganizer = findUserEvents; // For backward compatibility if needed, but we should update usage

/**
 * Counts an organizer's "live" events — active events that are still being run
 * (status `draft` or `published`). Completed/cancelled/inactive events do not
 * count, since they no longer require organizer access. Used to decide whether
 * a user should remain an organizer. See reconcileOrganizerRole.
 */
export const countLiveEventsByOrganizer = async (organizerId: number) => {
	const result = await db
		.select({ value: count() })
		.from(events)
		.where(
			and(
				eq(events.organizerId, organizerId),
				eq(events.isActive, true),
				inArray(events.status, ["draft", "published"]),
			),
		);

	return Number(result[0]?.value ?? 0);
};

const getOffset = ({ page, limit }: PaginationQuery) => (page - 1) * limit;

const attachAttendeeSummary = async <T extends { id: string }>(items: T[]) => {
	if (items.length === 0) {
		return items.map((item) => ({
			...item,
			attendees: {
				total: 0,
				firstThree: [],
			},
			interestedCount: 0,
		}));
	}

	const eventIds = items.map((item) => item.id);
	const [attendeeCounts, wishlistCounts] = await Promise.all([
		db
			.select({
				eventId: eventRegistrations.eventId,
				total: sql<number>`cast(count(*) as integer)`,
			})
			.from(eventRegistrations)
			.where(inArray(eventRegistrations.eventId, eventIds))
			.groupBy(eventRegistrations.eventId),
		db
			.select({
				eventId: eventWishlists.eventId,
				total: sql<number>`cast(count(*) as integer)`,
			})
			.from(eventWishlists)
			.where(inArray(eventWishlists.eventId, eventIds))
			.groupBy(eventWishlists.eventId),
	]);

	const attendeeCountMap = new Map(
		attendeeCounts.map((row) => [row.eventId, row.total]),
	);
	const wishlistCountMap = new Map(
		wishlistCounts.map((row) => [row.eventId, row.total]),
	);

	return items.map((item) => ({
		...item,
		attendees: {
			total: attendeeCountMap.get(item.id) ?? 0,
			firstThree: [],
		},
		interestedCount: wishlistCountMap.get(item.id) ?? 0,
	}));
};

export const findPublishedEvents = async ({
	page,
	limit,
	q,
	tag,
	userId,
}: PaginationQuery & { tag?: string; userId?: number }) => {
	const normalizedQuery = q?.trim();
	const searchClause = normalizedQuery
		? or(
				ilike(events.title, `%${normalizedQuery}%`),
				ilike(events.description, `%${normalizedQuery}%`),
				ilike(events.location, `%${normalizedQuery}%`),
				buildTagSearchClause(normalizedQuery),
			)
		: undefined;
	const tagClause = buildExactTagClause(tag);
	const visibilityClause = userId
		? and(eq(events.status, "published"), ne(events.organizerId, userId))
		: eq(events.status, "published");
	const whereClause = and(
		eq(events.isActive, true),
		visibilityClause,
		searchClause,
		tagClause,
	);
	const [{ total }] = await db
		.select({ total: sql<number>`cast(count(*) as integer)` })
		.from(events)
		.where(whereClause);

	const items = await db
		.select()
		.from(events)
		.where(whereClause)
		.orderBy(desc(events.startAt))
		.limit(limit)
		.offset(getOffset({ page, limit }));

	return createPaginatedResult(
		await attachAttendeeSummary(items),
		page,
		limit,
		total,
	);
};

export const findNearbyEvents = async ({
	page,
	limit,
	q,
	tag,
	userId,
	latitude,
	longitude,
	minRadiusKm = 0,
	radiusKm,
}: PaginationQuery & {
	tag?: string;
	userId?: number;
	latitude: number;
	longitude: number;
	minRadiusKm?: number;
	radiusKm: number;
}) => {
	const normalizedQuery = q?.trim();
	const searchClause = normalizedQuery
		? or(
				ilike(events.title, `%${normalizedQuery}%`),
				ilike(events.description, `%${normalizedQuery}%`),
				ilike(events.location, `%${normalizedQuery}%`),
				buildTagSearchClause(normalizedQuery),
			)
		: undefined;
	const tagClause = buildExactTagClause(tag);
	const visibilityClause = userId
		? and(eq(events.status, "published"), ne(events.organizerId, userId))
		: eq(events.status, "published");
	const baseWhereClause = and(
		eq(events.isActive, true),
		visibilityClause,
		searchClause,
		tagClause,
		sql`${events.meta} ->> 'latitude' is not null and ${events.meta} ->> 'latitude' != '0'`,
		sql`${events.meta} ->> 'longitude' is not null and ${events.meta} ->> 'longitude' != '0'`,
	);

	const candidates = await db
		.select()
		.from(events)
		.where(baseWhereClause)
		.orderBy(desc(events.startAt));

	const nearbyItems = candidates
		.map((event) => {
			const eventLatitude = event.meta?.latitude;
			const eventLongitude = event.meta?.longitude;

			if (
				typeof eventLatitude !== "number" ||
				typeof eventLongitude !== "number" ||
				(eventLatitude === 0 && eventLongitude === 0)
			) {
				return null;
			}

			const earthRadiusKm = 6371;
			const toRadians = (value: number) => (value * Math.PI) / 180;
			const dLat = toRadians(eventLatitude - latitude);
			const dLon = toRadians(eventLongitude - longitude);
			const lat1 = toRadians(latitude);
			const lat2 = toRadians(eventLatitude);
			const a =
				Math.sin(dLat / 2) ** 2 +
				Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
			const distanceKm =
				2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

			return {
				event,
				distanceKm,
			};
		})
		.filter((item) => item !== null)
		.sort((left, right) => left.distanceKm - right.distanceKm);

	const sortedItems = nearbyItems.filter(
		(item) => item.distanceKm > minRadiusKm && item.distanceKm <= radiusKm,
	);
	const total = sortedItems.length;
	const paginatedItems = sortedItems
		.slice(getOffset({ page, limit }), getOffset({ page, limit }) + limit)
		.map((item) => ({
			...item.event,
			distanceKm: Number(item.distanceKm.toFixed(2)),
		}));

	return createPaginatedResult(
		await attachAttendeeSummary(paginatedItems),
		page,
		limit,
		total,
	);
};

export const findFeaturedEvents = async ({
	page,
	limit,
	q,
	tag,
	userId,
}: PaginationQuery & { tag?: string; userId?: number }) => {
	const normalizedQuery = q?.trim();
	const searchClause = normalizedQuery
		? or(
				ilike(events.title, `%${normalizedQuery}%`),
				ilike(events.description, `%${normalizedQuery}%`),
				ilike(events.location, `%${normalizedQuery}%`),
				buildTagSearchClause(normalizedQuery),
			)
		: undefined;
	const tagClause = buildExactTagClause(tag);
	const whereClause = and(
		eq(events.status, "published"),
		eq(events.isActive, true),
		userId ? ne(events.organizerId, userId) : undefined,
		searchClause,
		tagClause,
	);
	const [{ total }] = await db
		.select({ total: sql<number>`cast(count(*) as integer)` })
		.from(events)
		.where(whereClause);

	const items = await db
		.select({
			event: events,
			attendeeCount:
				sql<number>`cast(count(${eventRegistrations.id}) as integer)`.mapWith(
					Number,
				),
		})
		.from(events)
		.leftJoin(eventRegistrations, eq(eventRegistrations.eventId, events.id))
		.where(whereClause)
		.groupBy(events.id)
		.orderBy(
			sql`cast(count(${eventRegistrations.id}) as integer) desc`,
			desc(events.startAt),
		)
		.limit(limit)
		.offset(getOffset({ page, limit }));

	return createPaginatedResult(
		await attachAttendeeSummary(items.map((item) => item.event)),
		page,
		limit,
		total,
	);
};

export const findUpcomingEvents = async ({ page, limit }: PaginationQuery) => {
	const whereClause = and(
		eq(events.status, "published"),
		eq(events.isActive, true),
		gt(events.startAt, new Date()),
	);
	const [{ total }] = await db
		.select({ total: sql<number>`cast(count(*) as integer)` })
		.from(events)
		.where(whereClause);

	const items = await db
		.select()
		.from(events)
		.where(whereClause)
		.orderBy(desc(events.startAt))
		.limit(limit)
		.offset(getOffset({ page, limit }));

	return createPaginatedResult(
		await attachAttendeeSummary(items),
		page,
		limit,
		total,
	);
};

export const findAllEvents = async () => {
	return db
		.select()
		.from(events)
		.where(eq(events.isActive, true))
		.orderBy(desc(events.createdAt));
};

export const findAllEventsAdmin = async () => {
	const rows = await db
		.select({
			event: events,
			organizer: {
				id: users.id,
				email: users.email,
				name: users.name,
			},
		})
		.from(events)
		.leftJoin(users, eq(events.organizerId, users.id))
		.orderBy(desc(events.createdAt));

	const paymentSummaries = await db
		.select({
			eventId: eventPayments.eventId,
			completedPayments:
				sql<number>`cast(count(${eventPayments.id}) as integer)`.mapWith(
					Number,
				),
			grossRevenue:
				sql<number>`cast(coalesce(sum(${eventPayments.amount}), 0) as integer)`.mapWith(
					Number,
				),
		})
		.from(eventPayments)
		.where(eq(eventPayments.status, "completed"))
		.groupBy(eventPayments.eventId);

	const summariesByEventId = new Map(
		paymentSummaries.map((summary) => [summary.eventId, summary]),
	);

	return rows.map((row) => {
		const summary = summariesByEventId.get(row.event.id);
		const grossRevenue = summary?.grossRevenue ?? 0;

		return {
			...row,
			revenue: {
				grossRevenue,
				platformCommissionRate: PLATFORM_COMMISSION_RATE,
				platformCommission: calculatePlatformCommission(grossRevenue),
				netRevenue: calculateNetRevenue(grossRevenue),
				completedPayments: summary?.completedPayments ?? 0,
			},
		};
	});
};

export const findUserEventsPaginated = async (
	userId: number,
	{ page, limit }: PaginationQuery,
) => {
	const whereClause = and(
		eq(events.isActive, true),
		or(
			eq(events.organizerId, userId),
			exists(
				db
					.select()
					.from(eventCollaborators)
					.where(
						and(
							eq(eventCollaborators.eventId, events.id),
							eq(eventCollaborators.userId, userId),
							eq(eventCollaborators.isActive, true),
						),
					),
			),
		),
	);

	const [{ total }] = await db
		.select({ total: sql<number>`cast(count(*) as integer)` })
		.from(events)
		.where(whereClause);

	const items = await db
		.select()
		.from(events)
		.where(whereClause)
		.orderBy(desc(events.createdAt))
		.limit(limit)
		.offset(getOffset({ page, limit }));

	return createPaginatedResult(items, page, limit, total);
};

export const setEventActive = async (eventId: string, isActive: boolean) => {
	return db
		.update(events)
		.set({
			isActive,
			updatedAt: new Date(),
		})
		.where(eq(events.id, eventId))
		.returning();
};

/* ======================================================
   UPDATE
====================================================== */

export const updateEvent = async (
	eventId: string,
	data: Partial<InsertEvent>,
) => {
	return db
		.update(events)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(events.id, eventId))
		.returning();
};

export const updateEventStatus = async (
	eventId: string,
	status: "draft" | "published" | "cancelled" | "completed",
) => {
	return db
		.update(events)
		.set({
			status,
			updatedAt: new Date(),
		})
		.where(eq(events.id, eventId))
		.returning();
};

/* ======================================================
   DELETE
====================================================== */

export const deactivateEvent = async (eventId: string) => {
	return db
		.update(events)
		.set({
			isActive: false,
			updatedAt: new Date(),
		})
		.where(eq(events.id, eventId))
		.returning();
};

export const findEventAttendees = async (eventId: string) => {
	return db
		.select({
			id: eventRegistrations.id,
			userId: eventRegistrations.userId,
			userName: users.name,
			userEmail: users.email,
			status: eventRegistrations.status,
			avatarUrl: users.avatarUrl,
			registeredAt: eventRegistrations.registeredAt,
			subEventCount: sql<number>`cast(coalesce(sum(case when ${registrationSubEvents.status} <> 'cancelled' then 1 else 0 end), 0) as integer)`,
			subEventScanCount:
				sql<number>`cast(coalesce(sum(${subEventPasses.scanCount}), 0) as integer)`.mapWith(
					Number,
				),
			subEventLastScannedAt: sql<Date | null>`max(${subEventPasses.lastScannedAt})`,
			ticket: {
				id: eventTickets.id,
				ticketCode: eventTickets.ticketCode,
				ticketType: eventTickets.ticketType,
				status: eventTickets.status,
				checkInStatus: eventTickets.checkInStatus,
				checkedInAt: eventTickets.checkedInAt,
			},
		})
		.from(eventRegistrations)
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.leftJoin(
			eventTickets,
			eq(eventRegistrations.id, eventTickets.registrationId),
		)
		.leftJoin(
			registrationSubEvents,
			eq(eventRegistrations.id, registrationSubEvents.registrationId),
		)
		.leftJoin(
			subEventPasses,
			eq(registrationSubEvents.id, subEventPasses.registrationSubEventId),
		)
		.where(eq(eventRegistrations.eventId, eventId))
		.groupBy(
			eventRegistrations.id,
			eventRegistrations.userId,
			users.name,
			users.email,
			users.avatarUrl,
			eventRegistrations.status,
			eventRegistrations.registeredAt,
			eventTickets.id,
			eventTickets.ticketCode,
			eventTickets.ticketType,
			eventTickets.status,
			eventTickets.checkInStatus,
			eventTickets.checkedInAt,
		)
		.orderBy(desc(eventRegistrations.registeredAt));
};

export const findEventCheckInSummary = async (eventId: string) => {
	const [event] = await db
		.select({
			meta: events.meta,
		})
		.from(events)
		.where(eq(events.id, eventId))
		.limit(1);

	const [mainEvent] = await db
		.select({
			totalRegistrations:
				sql<number>`cast(count(distinct ${eventRegistrations.id}) as integer)`.mapWith(
					Number,
				),
			checkedInCount:
				sql<number>`cast(coalesce(sum(case when ${eventTickets.checkInStatus} = 'checked_in' then 1 else 0 end), 0) as integer)`.mapWith(
					Number,
				),
			scanCount:
				sql<number>`cast(coalesce(sum(${eventTickets.scanCount}), 0) as integer)`.mapWith(
					Number,
				),
		})
		.from(eventRegistrations)
		.leftJoin(
			eventTickets,
			eq(eventRegistrations.id, eventTickets.registrationId),
		)
		.where(eq(eventRegistrations.eventId, eventId));

	const subEvents = await db
		.select({
			id: eventSubEvents.id,
			title: eventSubEvents.title,
			scanMode: eventSubEvents.scanMode,
			assignedCount:
				sql<number>`cast(coalesce(count(distinct case when ${registrationSubEvents.status} <> 'cancelled' then ${registrationSubEvents.id} end), 0) as integer)`.mapWith(
					Number,
				),
			scannedCount:
				sql<number>`cast(coalesce(sum(${subEventPasses.scanCount}), 0) as integer)`.mapWith(
					Number,
				),
			usedCount:
				sql<number>`cast(coalesce(sum(case when ${subEventPasses.scanCount} > 0 then 1 else 0 end), 0) as integer)`.mapWith(
					Number,
				),
		})
		.from(eventSubEvents)
		.leftJoin(
			registrationSubEvents,
			eq(eventSubEvents.id, registrationSubEvents.subEventId),
		)
		.leftJoin(
			subEventPasses,
			eq(registrationSubEvents.id, subEventPasses.registrationSubEventId),
		)
		.where(eq(eventSubEvents.eventId, eventId))
		.groupBy(eventSubEvents.id)
		.orderBy(desc(eventSubEvents.createdAt));

	return {
		mainEvent: {
			entryMode: event?.meta?.entryMode ?? "single_use",
			totalRegistrations: mainEvent?.totalRegistrations ?? 0,
			checkedInCount: mainEvent?.checkedInCount ?? 0,
			scanCount: mainEvent?.scanCount ?? 0,
		},
		subEvents,
	};
};

export const findEventBadgeExportRows = async (eventId: string) => {
	return db
		.select({
			event: {
				id: events.id,
				title: events.title,
				startAt: events.startAt,
				endAt: events.endAt,
				location: events.location,
				coverImage: events.coverImage,
				thumbnail: events.thumbnail,
				meta: events.meta,
			},
			registration: {
				id: eventRegistrations.id,
				status: eventRegistrations.status,
				registeredAt: eventRegistrations.registeredAt,
			},
			user: {
				id: users.id,
				name: users.name,
				email: users.email,
				avatarUrl: users.avatarUrl,
			},
			ticket: {
				id: eventTickets.id,
				ticketCode: eventTickets.ticketCode,
				ticketType: eventTickets.ticketType,
				status: eventTickets.status,
				checkInStatus: eventTickets.checkInStatus,
				qrToken: eventTickets.qrToken,
				attendeeName: eventTickets.attendeeName,
				attendeeEmail: eventTickets.attendeeEmail,
			},
			registrationSubEvent: {
				id: registrationSubEvents.id,
				status: registrationSubEvents.status,
			},
			subEvent: {
				id: eventSubEvents.id,
				title: eventSubEvents.title,
				type: eventSubEvents.type,
				scanMode: eventSubEvents.scanMode,
			},
			pass: {
				id: subEventPasses.id,
				code: subEventPasses.code,
				status: subEventPasses.status,
				qrToken: subEventPasses.qrToken,
			},
		})
		.from(eventRegistrations)
		.innerJoin(events, eq(eventRegistrations.eventId, events.id))
		.innerJoin(users, eq(eventRegistrations.userId, users.id))
		.innerJoin(
			eventTickets,
			eq(eventRegistrations.id, eventTickets.registrationId),
		)
		.leftJoin(
			registrationSubEvents,
			eq(eventRegistrations.id, registrationSubEvents.registrationId),
		)
		.leftJoin(
			eventSubEvents,
			eq(registrationSubEvents.subEventId, eventSubEvents.id),
		)
		.leftJoin(
			subEventPasses,
			eq(registrationSubEvents.id, subEventPasses.registrationSubEventId),
		)
		.where(eq(eventRegistrations.eventId, eventId))
		.orderBy(
			desc(eventRegistrations.registeredAt),
			desc(registrationSubEvents.createdAt),
		);
};
