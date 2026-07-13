import { and, desc, eq, sql } from "drizzle-orm";
import {
	createPaginatedResult,
	type PaginationQuery,
} from "@/common/models/pagination";
import { db, events, eventWishlists } from "@/db";

export type InsertWishlist = typeof eventWishlists.$inferInsert;
export type SelectWishlist = typeof eventWishlists.$inferSelect;

/* ======================================================
   CREATE
====================================================== */

export const addToWishlist = async (userId: number, eventId: string) => {
	const [existing] = await db
		.select()
		.from(eventWishlists)
		.where(
			and(
				eq(eventWishlists.userId, userId),
				eq(eventWishlists.eventId, eventId),
			),
		);

	if (existing) return existing;

	const [wishlist] = await db
		.insert(eventWishlists)
		.values({ userId, eventId })
		.returning();
	return wishlist;
};

/* ======================================================
   READ
====================================================== */

export const findUserWishlist = async (
	userId: number,
	{ page, limit }: PaginationQuery,
) => {
	const [{ total }] = await db
		.select({ total: sql<number>`cast(count(*) as integer)` })
		.from(eventWishlists)
		.innerJoin(events, eq(eventWishlists.eventId, events.id))
		.where(eq(eventWishlists.userId, userId));

	const rows = await db
		.select({
			wishlist: eventWishlists,
			event: events,
		})
		.from(eventWishlists)
		.innerJoin(events, eq(eventWishlists.eventId, events.id))
		.where(eq(eventWishlists.userId, userId))
		.orderBy(desc(eventWishlists.createdAt))
		.limit(limit)
		.offset((page - 1) * limit);

	return createPaginatedResult(
		rows.map((row) => ({
			...row.wishlist,
			event: row.event,
		})),
		page,
		limit,
		total,
	);
};

/* ======================================================
   DELETE
====================================================== */

export const removeFromWishlist = async (userId: number, eventId: string) => {
	return db
		.delete(eventWishlists)
		.where(
			and(
				eq(eventWishlists.userId, userId),
				eq(eventWishlists.eventId, eventId),
			),
		)
		.returning();
};
