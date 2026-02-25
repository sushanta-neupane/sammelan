import { db, events } from "@/db";
import { eq, and, desc, gt } from "drizzle-orm";

export type InsertEvent = typeof events.$inferInsert;
export type SelectEvent = typeof events.$inferSelect;

/* ======================================================
   CREATE
====================================================== */

export const insertEvent = async (data: InsertEvent) => {
  return db.insert(events).values(data).returning();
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

export const findEventsByOrganizer = async (organizerId: number) => {
  return db
    .select()
    .from(events)
    .where(eq(events.organizerId, organizerId))
    .orderBy(desc(events.createdAt));
};

export const findPublishedEvents = async () => {
  return db
    .select()
    .from(events)
    .where(
      and(eq(events.status, "published"), eq(events.isActive, true))
    )
    .orderBy(desc(events.startAt));
};

export const findUpcomingEvents = async () => {
  return db
    .select()
    .from(events)
    .where(
      and(
        eq(events.status, "published"),
        eq(events.isActive, true),
        gt(events.startAt, new Date())
      )
    )
    .orderBy(desc(events.startAt));
};

/* ======================================================
   UPDATE
====================================================== */

export const updateEvent = async (
  eventId: string,
  data: Partial<InsertEvent>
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
  status: "draft" | "published" | "cancelled" | "completed"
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
