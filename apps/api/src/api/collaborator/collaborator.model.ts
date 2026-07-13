import { and, desc, eq } from "drizzle-orm";
import { db, eventCollaborators, users } from "@/db";

export type InsertCollaborator = typeof eventCollaborators.$inferInsert;
export type SelectCollaborator = typeof eventCollaborators.$inferSelect;

/* ======================================================
   CREATE / UPDATE
====================================================== */

export const addCollaborator = async (data: InsertCollaborator) => {
	const [collaborator] = await db
		.insert(eventCollaborators)
		.values(data)
		.onConflictDoUpdate({
			target: [eventCollaborators.eventId, eventCollaborators.userId],
			set: {
				role: data.role,
				status: data.status,
				invitedBy: data.invitedBy,
				canViewEvent: data.canViewEvent,
				canEditEvent: data.canEditEvent,
				canViewRegistrations: data.canViewRegistrations,
				canManageRegistrations: data.canManageRegistrations,
				canCheckIn: data.canCheckIn,
				canViewScanLogs: data.canViewScanLogs,
				canManageCollaborators: data.canManageCollaborators,
				updatedAt: new Date(),
			},
		})
		.returning();
	return collaborator;
};

export const updateCollaborator = async (
	eventId: string,
	userId: number,
	data: Partial<InsertCollaborator>,
) => {
	const [updated] = await db
		.update(eventCollaborators)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(
			and(
				eq(eventCollaborators.eventId, eventId),
				eq(eventCollaborators.userId, userId),
			),
		)
		.returning();
	return updated;
};

/* ======================================================
   HELPERS
====================================================== */

const mapToCollaborator = (row: SelectCollaborator) => {
	const {
		canViewEvent,
		canEditEvent,
		canViewRegistrations,
		canManageRegistrations,
		canCheckIn,
		canViewScanLogs,
		canManageCollaborators,
		...rest
	} = row;

	return {
		...rest,
		permissions: {
			canViewEvent,
			canEditEvent,
			canViewRegistrations,
			canManageRegistrations,
			canCheckIn,
			canViewScanLogs,
			canManageCollaborators,
		},
	};
};

/* ======================================================
   READ
====================================================== */

export const findCollaboratorsByEventId = async (eventId: string) => {
	const rows = await db
		.select({
			collaborator: eventCollaborators,
			user: {
				id: users.id,
				name: users.name,
				email: users.email,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(eventCollaborators)
		.innerJoin(users, eq(eventCollaborators.userId, users.id))
		.where(eq(eventCollaborators.eventId, eventId))
		.orderBy(desc(eventCollaborators.createdAt));

	return rows.map((row) => ({
		...mapToCollaborator(row.collaborator),
		user: row.user,
	}));
};

export const findCollaborator = async (eventId: string, userId: number) => {
	const [collaborator] = await db
		.select()
		.from(eventCollaborators)
		.where(
			and(
				eq(eventCollaborators.eventId, eventId),
				eq(eventCollaborators.userId, userId),
			),
		);
	return collaborator ? mapToCollaborator(collaborator) : null;
};

/* ======================================================
   DELETE
====================================================== */

export const removeCollaborator = async (eventId: string, userId: number) => {
	return db
		.delete(eventCollaborators)
		.where(
			and(
				eq(eventCollaborators.eventId, eventId),
				eq(eventCollaborators.userId, userId),
			),
		)
		.returning();
};
