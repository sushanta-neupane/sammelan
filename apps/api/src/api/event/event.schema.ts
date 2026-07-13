import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";
import { PaginationQueryObjectSchema } from "@/common/models/pagination";
import {
	CreateQuestionSchema,
	UpdateNestedQuestionSchema,
} from "../event-registration/question.schema";
import {
	CreateSubEventInputSchema,
	RegistrationSubEventSchema,
	SubEventScanModeSchema,
	SubEventSchema,
	UpdateSubEventInputObjectSchema,
} from "../sub-event/sub-event.schema";

extendZodWithOpenApi(z);

export const EventStatus = z.enum([
	"draft",
	"published",
	"cancelled",
	"completed",
]);
export const EventMode = z.enum(["online", "offline"]);
const BooleanLikeSchema = z.preprocess((value) => {
	if (typeof value === "string") {
		if (value === "true") return true;
		if (value === "false") return false;
	}

	return value;
}, z.boolean());

export const SetEventActiveSchema = BodySchema(
	z.object({
		isActive: z.boolean().openapi("Set whether the event is active"),
	}),
);

const EventMetaSchema = z.object({
	tags: z.array(z.string()).optional(),
	seoTitle: z.string().optional(),
	seoDescription: z.string().optional(),
	eventType: EventMode.optional(),
	platform: z.string().optional(),
	meetingUrl: z.string().url().optional(),
	meetingPasscode: z.string().optional(),
	meetingNotes: z.string().optional(),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
	locationLabel: z.string().optional(),
	entryMode: SubEventScanModeSchema.optional(),
});

// Base Event Object for documentation
const EventSchema = z
	.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		organizerId: z.number().openapi({ example: 1 }),
		title: z.string().openapi({ example: "Tech Conference 2026" }),
		description: z
			.string()
			.nullish()
			.openapi({ example: "The biggest tech conference of the year." }),
		location: z.string().nullish().openapi({ example: "Kathmandu, Nepal" }),
		startAt: z.string().datetime().openapi({ example: "2026-03-01T09:00:00Z" }),
		endAt: z.string().datetime().openapi({ example: "2026-03-01T17:00:00Z" }),
		registrationStartsAt: z
			.string()
			.datetime()
			.nullish()
			.openapi({ example: "2026-02-01T09:00:00Z" }),
		registrationEndsAt: z
			.string()
			.datetime()
			.nullish()
			.openapi({ example: "2026-02-28T17:00:00Z" }),
		maxAttendees: z.number().int().nullish().openapi({ example: 250 }),
		isPaid: z.boolean().openapi({ example: false }),
		price: z.number().int().min(0).openapi({ example: 0 }),
		thumbnail: z
			.string()
			.url()
			.nullish()
			.openapi({ example: "https://example.com/thumb.jpg" }),
		coverImage: z
			.string()
			.url()
			.nullish()
			.openapi({ example: "https://example.com/cover.jpg" }),
		meta: EventMetaSchema.nullish(),
		status: EventStatus.openapi({ example: "draft" }),
		attendees: z
			.object({
				total: z.number().openapi({ example: 42 }),
				firstThree: z
					.array(
						z.object({
							name: z.string().openapi({ example: "Sushanta Neupane" }),
							avatarUrl: z
								.string()
								.nullish()
								.openapi({ example: "https://example.com/avatar.jpg" }),
						}),
					)
					.openapi({
						example: [
							{
								name: "Sushanta Neupane",
								avatarUrl: "https://example.com/avatar.jpg",
							},
						],
					}),
			})
			.openapi({ description: "Summary of attendees" }),
		interestedCount: z
			.number()
			.optional()
			.openapi({
				example: 17,
				description: "Number of users who added this event to their wishlist",
			}),
		collaborator: z
			.object({
				id: z.string().uuid(),
				role: z.string(),
				permissions: z.object({
					canViewEvent: z.boolean(),
					canEditEvent: z.boolean(),
					canViewRegistrations: z.boolean(),
					canManageRegistrations: z.boolean(),
					canCheckIn: z.boolean(),
					canViewScanLogs: z.boolean(),
					canManageCollaborators: z.boolean(),
				}),
			})
			.nullish()
			.openapi({
				description: "Current user's collaborator info if applicable",
			}),
		subEvents: z.array(SubEventSchema).optional(),
		currentUserRegistration: z
			.object({
				id: z.string().uuid(),
				status: z.string(),
				qrCode: z.string().nullish(),
				registeredAt: z.string().datetime(),
				ticket: z
					.object({
						id: z.string().uuid().nullish(),
						ticketCode: z.string().nullish(),
						ticketType: z.string().nullish(),
						status: z.string().nullish(),
						checkInStatus: z.string().nullish(),
						checkedInAt: z.string().datetime().nullish(),
						qrToken: z.string().nullish(),
					})
					.nullish(),
				payment: z
					.object({
						id: z.string().uuid(),
						method: z.enum(["esewa", "pay_at_event"]),
						status: z.enum([
							"initiated",
							"pending",
							"completed",
							"failed",
							"cancelled",
						]),
						amount: z.number().int(),
						transactionUuid: z.string(),
						transactionCode: z.string().nullish(),
						paidAt: z.string().datetime().nullish(),
					})
					.nullish(),
				subEvents: z.array(RegistrationSubEventSchema),
			})
			.nullish(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
		isActive: z.boolean(),
	})
	.openapi("Event");

// Create Event
const addEventDateValidation = <T extends z.AnyZodObject>(schema: T) =>
	schema.superRefine((data, ctx) => {
		const eventData = data as {
			startAt?: string;
			endAt?: string;
			registrationStartsAt?: string;
			registrationEndsAt?: string;
			isPaid?: boolean;
			price?: number;
		};

		if (!eventData.startAt || !eventData.endAt) {
			return;
		}

		if (new Date(eventData.endAt) <= new Date(eventData.startAt)) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "endAt must be after startAt",
				path: ["endAt"],
			});
		}

		if (
			eventData.registrationStartsAt &&
			eventData.registrationEndsAt &&
			new Date(eventData.registrationEndsAt) <=
				new Date(eventData.registrationStartsAt)
		) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "registrationEndsAt must be after registrationStartsAt",
				path: ["registrationEndsAt"],
			});
		}

		if (eventData.isPaid && (!eventData.price || eventData.price <= 0)) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "price must be greater than 0 for paid events",
				path: ["price"],
			});
		}
	});

const createOrUpdateEventBodyBase = {
	title: z
		.string()
		.min(1)
		.optional()
		.openapi({ example: "Tech Conference 2026" }),
	description: z
		.string()
		.optional()
		.openapi({ example: "The biggest tech conference of the year." }),
	location: z.string().optional().openapi({ example: "Kathmandu, Nepal" }),
	startAt: z
		.string()
		.datetime()
		.optional()
		.openapi({ example: "2026-03-01T09:00:00Z" }),
	endAt: z
		.string()
		.datetime()
		.optional()
		.openapi({ example: "2026-03-01T17:00:00Z" }),
	registrationStartsAt: z
		.string()
		.datetime()
		.optional()
		.openapi({ example: "2026-02-01T09:00:00Z" }),
	registrationEndsAt: z
		.string()
		.datetime()
		.optional()
		.openapi({ example: "2026-02-28T17:00:00Z" }),
	maxAttendees: z.coerce
		.number()
		.int()
		.positive()
		.optional()
		.openapi({ example: 250 }),
	isPaid: BooleanLikeSchema.optional().openapi({ example: false }),
	price: z.coerce.number().int().min(0).optional().openapi({ example: 0 }),
	status: EventStatus.optional(),
	meta: EventMetaSchema.optional(),
	questions: z.array(CreateQuestionSchema.shape.body).optional(),
	subEvents: z.array(CreateSubEventInputSchema).optional(),
};

export const CreateEventSchema = BodySchema(
	addEventDateValidation(
		z.object({
			...createOrUpdateEventBodyBase,
			title: z.string().min(1).openapi({ example: "Tech Conference 2026" }),
			startAt: z
				.string()
				.datetime()
				.openapi({ example: "2026-03-01T09:00:00Z" }),
			endAt: z.string().datetime().openapi({ example: "2026-03-01T17:00:00Z" }),
		}),
	),
);

// Update Event
export const UpdateEventSchema = BodySchema(
	addEventDateValidation(
		z.object({
			...createOrUpdateEventBodyBase,
			questions: z.array(UpdateNestedQuestionSchema).optional(),
			subEvents: z
				.array(
					UpdateSubEventInputObjectSchema.extend({
						id: z.string().uuid().optional(),
					}),
				)
				.optional(),
		}),
	),
);

// Path Parameters
export const EventIdSchema = ParamsSchema(
	z.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

// Update Status Schema
export const UpdateEventStatusSchema = BodySchema(
	z.object({
		status: EventStatus,
	}),
);

export type CreateEventType = z.infer<typeof CreateEventSchema>["body"];
export type UpdateEventType = z.infer<typeof UpdateEventSchema>["body"];
export type EventIdType = z.infer<typeof EventIdSchema>["params"];
export type UpdateEventStatusType = z.infer<
	typeof UpdateEventStatusSchema
>["body"];

export const AttendeeSchema = z
	.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		userId: z.number().openapi({ example: 1 }),
		userName: z.string().nullish().openapi({ example: "Sushanta Neupane" }),
		userEmail: z.string().email().openapi({ example: "sushanta@example.com" }),
		status: z.string().openapi({ example: "confirmed" }),
		registeredAt: z
			.string()
			.datetime()
			.openapi({ example: "2026-03-21T12:00:00Z" }),
		subEventCount: z.number().int().nonnegative().openapi({ example: 2 }),
		subEventScanCount: z.number().int().nonnegative().openapi({ example: 3 }),
		subEventLastScannedAt: z.string().datetime().nullish(),
		ticket: z
			.object({
				id: z.string().uuid().nullish(),
				ticketCode: z.string().nullish().openapi({ example: "EMS-A1B2C3" }),
				ticketType: z.string().nullish().openapi({ example: "general" }),
				status: z.string().nullish().openapi({ example: "active" }),
				checkInStatus: z
					.string()
					.nullish()
					.openapi({ example: "not_checked_in" }),
				checkedInAt: z.string().datetime().nullish(),
			})
			.nullish(),
	})
	.openapi("Attendee");

export const EventAttendeeListSchema = z.array(AttendeeSchema);

const BadgeExportSubEventPassSchema = z.object({
	id: z.string().uuid(),
	title: z.string(),
	type: z.string(),
	scanMode: SubEventScanModeSchema,
	code: z.string(),
	status: z.string(),
	qrToken: z.string(),
	qrSvg: z.string(),
});

const BadgeExportAttendeeSchema = z.object({
	registrationId: z.string().uuid(),
	registrationStatus: z.string(),
	registeredAt: z.string().datetime(),
	attendeeName: z.string(),
	attendeeEmail: z.string().email(),
	avatarUrl: z.string().nullish(),
	ticket: z.object({
		id: z.string().uuid(),
		ticketCode: z.string(),
		ticketType: z.string(),
		status: z.string(),
		checkInStatus: z.string(),
		qrToken: z.string(),
		qrSvg: z.string(),
	}),
	subEventPasses: z.array(BadgeExportSubEventPassSchema),
});

export const EventBadgeExportSchema = z
	.object({
		event: z.object({
			id: z.string().uuid(),
			title: z.string(),
			startAt: z.string().datetime(),
			endAt: z.string().datetime(),
			location: z.string().nullish(),
			coverImage: z.string().nullish(),
			thumbnail: z.string().nullish(),
			meta: EventMetaSchema.nullish(),
		}),
		attendees: z.array(BadgeExportAttendeeSchema),
	})
	.openapi("EventBadgeExport");

export const EventCheckInSummarySchema = z
	.object({
		mainEvent: z.object({
			entryMode: SubEventScanModeSchema,
			totalRegistrations: z.number().int().nonnegative(),
			checkedInCount: z.number().int().nonnegative(),
			scanCount: z.number().int().nonnegative(),
		}),
		subEvents: z.array(
			z.object({
				id: z.string().uuid(),
				title: z.string(),
				scanMode: SubEventScanModeSchema,
				assignedCount: z.number().int().nonnegative(),
				scannedCount: z.number().int().nonnegative(),
				usedCount: z.number().int().nonnegative(),
			}),
		),
	})
	.openapi("EventCheckInSummary");

export const NearbyEventsQueryObjectSchema = PaginationQueryObjectSchema.extend({
	latitude: z.coerce.number().min(-90).max(90),
	longitude: z.coerce.number().min(-180).max(180),
	minRadiusKm: z.coerce.number().min(0).max(500).default(0),
	radiusKm: z.coerce.number().positive().max(10000).default(30),
});

export const NearbyEventQuerySchema = z.object({
	query: NearbyEventsQueryObjectSchema,
});

export { EventSchema };
