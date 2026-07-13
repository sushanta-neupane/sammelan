import { eq, inArray } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { PLAN_LIMITS, resolveActivePlan } from "@/common/constants/plans";
import type { PaginationQuery } from "@/common/models/pagination";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { db, eventRegistrationQuestions, eventSubEvents, events } from "@/db";
import {
	promoteToOrganizer,
	reconcileOrganizerRole,
} from "../auth/role.service";
import { findCollaborator } from "../collaborator/collaborator.model";
import type { SelectQuestion } from "../event-registration/question.model";
import type { UpdateNestedQuestionType } from "../event-registration/question.schema";
import type {
	CreateSubEventType,
	UpdateSubEventType,
} from "../sub-event/sub-event.schema";
import {
	countActiveEventsByOrganizer,
	findUserPlan,
} from "../subscription/subscription.model";
import { generateQrSvg } from "../ticket/ticket.utils";
import {
	deactivateEvent,
	findAllEvents,
	findAllEventsAdmin,
	findEventAttendees,
	findEventBadgeExportRows,
	findEventById,
	findEventCheckInSummary,
	findFeaturedEvents,
	findNearbyEvents,
	findPublishedEvents,
	findUpcomingEvents,
	findUserEvents,
	findUserEventsPaginated,
	type InsertEvent,
	type SelectEvent,
	setEventActive,
	updateEventStatus,
} from "./event.model";

/* ======================================================
   PLAN LIMIT GUARD
====================================================== */

const assertPlanAllowsEventCreation = async (
	organizerId: number,
	input: { maxAttendees: number | null },
) => {
	const userRow = await findUserPlan(organizerId);
	const plan = userRow
		? resolveActivePlan(userRow.plan, userRow.planExpiresAt)
		: "free";
	const limits = PLAN_LIMITS[plan];

	if (Number.isFinite(limits.maxEvents)) {
		const activeCount = await countActiveEventsByOrganizer(organizerId);
		if (activeCount >= limits.maxEvents) {
			return {
				ok: false as const,
				response: ServiceResponse().failure(
					`Your ${plan} plan allows up to ${limits.maxEvents} events. Upgrade to Premium to create more.`,
					{
						code: "PLAN_EVENT_LIMIT",
						plan,
						limit: limits.maxEvents,
						current: activeCount,
					},
					StatusCodes.FORBIDDEN,
				),
			};
		}
	}

	if (
		Number.isFinite(limits.maxAttendeesPerEvent) &&
		input.maxAttendees !== null &&
		input.maxAttendees > limits.maxAttendeesPerEvent
	) {
		return {
			ok: false as const,
			response: ServiceResponse().failure(
				`Your ${plan} plan allows up to ${limits.maxAttendeesPerEvent} attendees per event. Upgrade to Premium for more.`,
				{
					code: "PLAN_ATTENDEE_LIMIT",
					plan,
					limit: limits.maxAttendeesPerEvent,
					requested: input.maxAttendees,
				},
				StatusCodes.FORBIDDEN,
			),
		};
	}

	return { ok: true as const };
};

/* ======================================================
   CREATE EVENT
====================================================== */

export const createEventService = async (
	organizerId: number,
	data: {
		title: string;
		description?: string;
		location?: string;
		startAt: Date;
		endAt: Date;
		registrationStartsAt?: Date;
		registrationEndsAt?: Date;
		maxAttendees?: number;
		isPaid?: boolean;
		price?: number;
		thumbnail?: string;
		coverImage?: string;
		meta?: {
			tags?: string[];
			seoTitle?: string;
			seoDescription?: string;
			eventType?: "online" | "offline";
			platform?: string;
			latitude?: number;
			longitude?: number;
			locationLabel?: string;
			entryMode?: "single_use" | "multi_use";
		};
		status?: "draft" | "published" | "cancelled" | "completed";
		questions?: {
			question: string;
			description?: string;
			type:
				| "text"
				| "textarea"
				| "number"
				| "email"
				| "phone"
				| "select"
				| "radio"
				| "checkbox"
				| "date";
			isRequired: boolean;
			sortOrder: number;
			options?: string[];
		}[];
		subEvents?: CreateSubEventType[];
	},
) => {
	try {
		if (data.endAt <= data.startAt) {
			return ServiceResponse().failure(
				"End date must be after start date",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (data.isPaid && (!data.price || data.price <= 0)) {
			return ServiceResponse().failure(
				"Price must be greater than 0 for paid events",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const planCheck = await assertPlanAllowsEventCreation(organizerId, {
			maxAttendees: data.maxAttendees ?? null,
		});
		if (!planCheck.ok) {
			return planCheck.response;
		}

		const { questions, subEvents, ...eventData } = data;

		const result = await db.transaction(async (tx) => {
			const [event] = await tx
				.insert(events)
				.values({
					...eventData,
					organizerId,
					status: data.status ?? "draft",
					isActive: true,
				})
				.returning();

			if (questions && questions.length > 0) {
				await tx.insert(eventRegistrationQuestions).values(
					questions.map((q) => ({
						...q,
						eventId: event.id,
					})),
				);
			}

			if (subEvents && subEvents.length > 0) {
				await tx.insert(eventSubEvents).values(
					subEvents.map((subEvent) => ({
						eventId: event.id,
						title: subEvent.title.trim(),
						description: subEvent.description?.trim() || null,
						type: subEvent.type,
						scanMode: subEvent.scanMode,
						price: subEvent.price,
						capacity: subEvent.capacity ?? null,
						maxPerRegistration: subEvent.maxPerRegistration,
						startsAt: subEvent.startsAt ? new Date(subEvent.startsAt) : null,
						endsAt: subEvent.endsAt ? new Date(subEvent.endsAt) : null,
						isRequired: subEvent.isRequired,
						isActive: subEvent.isActive,
					})),
				);
			}

			return event;
		});

		// Re-fetch to get questions and full structure
		const fullEvent = await findEventById(result.id);

		// Creating an event makes a plain user an organizer.
		await promoteToOrganizer(organizerId);

		return ServiceResponse().success(
			"Event created successfully",
			fullEvent,
			StatusCodes.CREATED,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET EVENT BY ID
====================================================== */

export const getEventByIdService = async (id: string, userId?: number) => {
	try {
		const event = await findEventById(id, userId);

		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		return ServiceResponse().success(
			"Event fetched successfully",
			event,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET USER EVENTS
====================================================== */

export const getMyEventsService = async (
	userId: number,
	pagination?: PaginationQuery,
) => {
	try {
		const events = pagination
			? await findUserEventsPaginated(userId, pagination)
			: await findUserEvents(userId);

		return ServiceResponse().success(
			"Events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET PUBLIC EVENTS
====================================================== */

export const getPublishedEventsService = async (
	pagination: PaginationQuery & { tag?: string },
	userId?: number,
) => {
	try {
		const events = await findPublishedEvents({
			...pagination,
			userId,
		});

		return ServiceResponse().success(
			"Published events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getFeaturedEventsService = async (
	pagination: PaginationQuery & { tag?: string },
	userId?: number,
) => {
	try {
		const events = await findFeaturedEvents({ ...pagination, userId });

		return ServiceResponse().success(
			"Featured events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getNearbyEventsService = async (
	params: PaginationQuery & {
		tag?: string;
		latitude: number;
		longitude: number;
		minRadiusKm: number;
		radiusKm: number;
	},
	userId?: number,
) => {
	try {
		const events = await findNearbyEvents({
			...params,
			userId,
		});

		return ServiceResponse().success(
			"Nearby events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getUpcomingEventsService = async (pagination: PaginationQuery) => {
	try {
		const events = await findUpcomingEvents(pagination);

		return ServiceResponse().success(
			"Upcoming events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getAllEventsService = async () => {
	try {
		const events = await findAllEvents();

		return ServiceResponse().success(
			"All events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getAdminEventsService = async () => {
	try {
		const events = await findAllEventsAdmin();

		return ServiceResponse().success(
			"All events fetched successfully",
			events,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const setEventActiveAdminService = async (
	eventId: string,
	isActive: boolean,
) => {
	try {
		const [updated] = await setEventActive(eventId, isActive);
		if (!updated) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (!isActive && updated.status !== "cancelled") {
			await updateEventStatus(eventId, "cancelled");
		}

		if (isActive && updated.status === "cancelled") {
			await updateEventStatus(eventId, "draft");
		}

		// Admin (de)activation flips an event in/out of the live state.
		await reconcileOrganizerRole(updated.organizerId);

		return ServiceResponse().success(
			"Event updated successfully",
			updated,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   UPDATE EVENT
====================================================== */

export const updateEventService = async (
	eventId: string,
	userId: number,
	data: Partial<InsertEvent> & {
		questions?: UpdateNestedQuestionType[];
		subEvents?: (UpdateSubEventType & { id?: string })[];
	},
) => {
	try {
		const existing = (await findEventById(eventId)) as
			| (SelectEvent & { questions: SelectQuestion[] })
			| null;

		if (!existing) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOrganizer = existing.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);
		const hasPermission =
			isOrganizer ||
			(collaborator?.isActive && collaborator.permissions.canEditEvent);

		if (!hasPermission) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		if (data.isPaid && (!data.price || data.price <= 0)) {
			return ServiceResponse().failure(
				"Price must be greater than 0 for paid events",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const { questions, subEvents, ...eventData } = data;

		await db.transaction(async (tx) => {
			// 1. Update event details
			const [updatedEvent] = await tx
				.update(events)
				.set({
					...eventData,
					updatedAt: new Date(),
				})
				.where(eq(events.id, eventId))
				.returning();

			// 2. Handle nested questions if provided
			if (questions !== undefined) {
				const existingQuestionIds = existing.questions.map((q) => q.id);
				const inputQuestionIds = questions
					.map((q) => q.id)
					.filter((id): id is string => !!id);

				// Delete questions not in input
				if (existingQuestionIds.length > 0) {
					const idsToDelete = existingQuestionIds.filter(
						(id) => !inputQuestionIds.includes(id),
					);
					if (idsToDelete.length > 0) {
						await tx
							.delete(eventRegistrationQuestions)
							.where(inArray(eventRegistrationQuestions.id, idsToDelete));
					}
				}

				// Update or Insert questions
				for (const q of questions) {
					if (q.id) {
						// Update existing
						await tx
							.update(eventRegistrationQuestions)
							.set({
								...q,
								updatedAt: new Date(),
							})
							.where(eq(eventRegistrationQuestions.id, q.id));
					} else {
						// Insert new
						await tx.insert(eventRegistrationQuestions).values({
							...q,
							eventId,
						});
					}
				}
			}

			if (subEvents !== undefined) {
				const existingSubEvents = await tx
					.select()
					.from(eventSubEvents)
					.where(eq(eventSubEvents.eventId, eventId));

				const incomingIds = new Set(
					subEvents.map((subEvent) => subEvent.id).filter(Boolean) as string[],
				);

				for (const subEvent of subEvents) {
					if (subEvent.id) {
						await tx
							.update(eventSubEvents)
							.set({
								title: subEvent.title?.trim(),
								description:
									typeof subEvent.description === "string"
										? subEvent.description.trim()
										: undefined,
								type: subEvent.type,
								scanMode: subEvent.scanMode,
								price: subEvent.price,
								capacity: subEvent.capacity === null ? null : subEvent.capacity,
								maxPerRegistration: subEvent.maxPerRegistration,
								startsAt:
									typeof subEvent.startsAt === "string"
										? new Date(subEvent.startsAt)
										: subEvent.startsAt === null
											? null
											: undefined,
								endsAt:
									typeof subEvent.endsAt === "string"
										? new Date(subEvent.endsAt)
										: subEvent.endsAt === null
											? null
											: undefined,
								isRequired: subEvent.isRequired,
								isActive: subEvent.isActive,
								updatedAt: new Date(),
							})
							.where(eq(eventSubEvents.id, subEvent.id));
					} else {
						await tx.insert(eventSubEvents).values({
							eventId,
							title: subEvent.title?.trim() || "Untitled sub-event",
							description: subEvent.description?.trim() || null,
							type: subEvent.type ?? "addon",
							scanMode: subEvent.scanMode ?? "single_use",
							price: subEvent.price ?? 0,
							capacity: subEvent.capacity ?? null,
							maxPerRegistration: subEvent.maxPerRegistration ?? 1,
							startsAt: subEvent.startsAt ? new Date(subEvent.startsAt) : null,
							endsAt: subEvent.endsAt ? new Date(subEvent.endsAt) : null,
							isRequired: subEvent.isRequired ?? false,
							isActive: subEvent.isActive ?? true,
						});
					}
				}

				const removedSubEvents = existingSubEvents.filter(
					(subEvent) => !incomingIds.has(subEvent.id),
				);

				if (removedSubEvents.length > 0) {
					await tx
						.update(eventSubEvents)
						.set({
							isActive: false,
							updatedAt: new Date(),
						})
						.where(
							inArray(
								eventSubEvents.id,
								removedSubEvents.map((subEvent) => subEvent.id),
							),
						);
				}
			}

			return updatedEvent;
		});

		// Re-fetch full event with questions
		const fullEvent = await findEventById(eventId);

		return ServiceResponse().success(
			"Event updated successfully",
			fullEvent,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   UPDATE STATUS
====================================================== */

export const updateEventStatusService = async (
	eventId: string,
	userId: number,
	status: "draft" | "published" | "cancelled" | "completed",
) => {
	try {
		const existing = await findEventById(eventId);

		if (!existing) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOrganizer = existing.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);
		const hasPermission =
			isOrganizer ||
			(collaborator?.isActive && collaborator.permissions.canEditEvent);

		if (!hasPermission) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const updated = await updateEventStatus(eventId, status);

		// A status change may take the organizer's last live event out of
		// rotation (completed/cancelled) or bring one back (re-published), so
		// reconcile their role against the new live-event count.
		await reconcileOrganizerRole(existing.organizerId);

		return ServiceResponse().success(
			"Event status updated successfully",
			updated[0],
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   DELETE (SOFT)
====================================================== */

export const deleteEventService = async (
	eventId: string,
	organizerId: number,
) => {
	try {
		const existing = await findEventById(eventId);

		if (!existing) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (existing.organizerId !== organizerId) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		await deactivateEvent(eventId);

		// Deleting an event may leave the organizer with no live events.
		await reconcileOrganizerRole(existing.organizerId);

		return ServiceResponse().success(
			"Event deleted successfully",
			null,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET EVENT ATTENDEES
====================================================== */

export const getEventAttendeesService = async (
	eventId: string,
	userId: number,
) => {
	try {
		const event = await findEventById(eventId);

		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOrganizer = event.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);
		const hasPermission =
			isOrganizer ||
			(collaborator?.isActive && collaborator.permissions.canViewRegistrations);

		if (!hasPermission) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const attendees = await findEventAttendees(eventId);

		return ServiceResponse().success(
			"Attendees fetched successfully",
			attendees,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getEventCheckInSummaryService = async (
	eventId: string,
	userId: number,
) => {
	try {
		const event = await findEventById(eventId);

		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOrganizer = event.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);
		const hasPermission =
			isOrganizer ||
			(collaborator?.isActive && collaborator.permissions.canCheckIn);

		if (!hasPermission) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const summary = await findEventCheckInSummary(eventId);

		return ServiceResponse().success(
			"Check-in summary fetched successfully",
			summary,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getEventBadgeExportService = async (
	eventId: string,
	userId: number,
) => {
	try {
		const event = await findEventById(eventId);

		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOrganizer = event.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);
		const hasPermission =
			isOrganizer ||
			(collaborator?.isActive &&
				(collaborator.permissions.canViewRegistrations ||
					collaborator.permissions.canManageRegistrations));

		if (!hasPermission) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const rows = await findEventBadgeExportRows(eventId);
		const attendeeMap = new Map<
			string,
			{
				registrationId: string;
				registrationStatus: string;
				registeredAt: Date;
				attendeeName: string;
				attendeeEmail: string;
				avatarUrl: string | null;
				ticket: {
					id: string;
					ticketCode: string;
					ticketType: string;
					status: string;
					checkInStatus: string;
					qrToken: string;
					qrSvg: string;
				};
				subEventPasses: Array<{
					id: string;
					title: string;
					type: string;
					scanMode: "single_use" | "multi_use";
					code: string;
					status: string;
					qrToken: string;
					qrSvg: string;
				}>;
			}
		>();

		for (const row of rows) {
			if (!row.ticket.id || row.registration.status === "cancelled") {
				continue;
			}

			const existing = attendeeMap.get(row.registration.id) ?? {
				registrationId: row.registration.id,
				registrationStatus: row.registration.status,
				registeredAt: row.registration.registeredAt,
				attendeeName:
					row.ticket.attendeeName || row.user.name || "Unnamed attendee",
				attendeeEmail: row.ticket.attendeeEmail || row.user.email,
				avatarUrl: row.user.avatarUrl,
				ticket: {
					id: row.ticket.id,
					ticketCode: row.ticket.ticketCode,
					ticketType: row.ticket.ticketType,
					status: row.ticket.status,
					checkInStatus: row.ticket.checkInStatus,
					qrToken: row.ticket.qrToken,
					qrSvg: await generateQrSvg(row.ticket.qrToken),
				},
				subEventPasses: [],
			};

			if (!attendeeMap.has(row.registration.id)) {
				attendeeMap.set(row.registration.id, existing);
			}

			const pass = row.pass;
			const subEvent = row.subEvent;
			const registrationSubEvent = row.registrationSubEvent;

			if (
				pass?.id &&
				subEvent?.id &&
				registrationSubEvent?.id &&
				registrationSubEvent.status !== "cancelled"
			) {
				const alreadyAdded = existing.subEventPasses.some(
					(item) => item.id === pass.id,
				);

				if (!alreadyAdded) {
					existing.subEventPasses.push({
						id: pass.id,
						title: subEvent.title,
						type: subEvent.type,
						scanMode: subEvent.scanMode,
						code: pass.code,
						status: pass.status,
						qrToken: pass.qrToken,
						qrSvg: await generateQrSvg(pass.qrToken),
					});
				}
			}
		}

		return ServiceResponse().success(
			"Badge export data fetched successfully",
			{
				event: {
					id: event.id,
					title: event.title,
					startAt: event.startAt,
					endAt: event.endAt,
					location: event.location,
					coverImage: event.coverImage,
					thumbnail: event.thumbnail,
					meta: event.meta,
				},
				attendees: [...attendeeMap.values()],
			},
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};
