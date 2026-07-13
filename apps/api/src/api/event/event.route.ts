import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";

import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import {
	PaginatedResultSchema,
	PaginationQueryObjectSchema,
	PaginationQuerySchema,
} from "@/common/models/pagination";
import { validateRequest } from "../../common/utils/httpHandlers";
import { authenticate, optionalAuthenticate } from "../auth/auth.middleware";
import { authorizeRoles } from "../auth/authorize.middleware";
import { authorizeCollaborator } from "../collaborator/collaborator.middleware";
import {
	CreateEventController,
	DeleteEventController,
	GetAdminEventsController,
	GetAllEventsController,
	GetEventAttendeesController,
	GetEventBadgeExportController,
	GetEventByIdController,
	GetEventCheckInSummaryController,
	GetFeaturedEventsController,
	GetMyEventsController,
	GetNearbyEventsController,
	GetPublishedEventsController,
	GetUpcomingEventsController,
	SetEventActiveAdminController,
	UpdateEventController,
	UpdateEventStatusController,
} from "./event.controller";
import {
	AttendeeSchema,
	CreateEventSchema,
	EventBadgeExportSchema,
	EventCheckInSummarySchema,
	EventIdSchema,
	EventSchema,
	NearbyEventQuerySchema,
	NearbyEventsQueryObjectSchema,
	SetEventActiveSchema,
	UpdateEventSchema,
	UpdateEventStatusSchema,
} from "./event.schema";
import { eventUploadMiddleware, parseEventMultipartBody } from "./event.upload";

export const eventRegistry = new OpenAPIRegistry();
export const eventRouter: ExpressRouter = ExpressRouter();

// ─── GET /api/event/published ────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "get",
	path: "/api/event/published",
	tags: ["Events"],
	summary: "Get paginated published events",
	security: [],
	request: { query: PaginationQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(EventSchema),
		"List of published events",
	),
});
eventRouter.get(
	"/published",
	optionalAuthenticate,
	validateRequest(PaginationQuerySchema),
	GetPublishedEventsController,
);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/featured",
	tags: ["Events"],
	summary: "Get paginated featured events",
	security: [],
	request: { query: PaginationQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(EventSchema),
		"List of featured events",
	),
});
eventRouter.get(
	"/featured",
	validateRequest(PaginationQuerySchema),
	GetFeaturedEventsController,
);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/nearby",
	tags: ["Events"],
	summary: "Get paginated nearby events",
	security: [],
	request: { query: NearbyEventsQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(EventSchema),
		"List of nearby events",
	),
});
eventRouter.get(
	"/nearby",
	optionalAuthenticate,
	validateRequest(NearbyEventQuerySchema),
	GetNearbyEventsController,
);

// ─── GET /api/event/upcoming ─────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "get",
	path: "/api/event/upcoming",
	tags: ["Events"],
	summary: "Get paginated upcoming events",
	security: [],
	request: { query: PaginationQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(EventSchema),
		"List of upcoming events",
	),
});
eventRouter.get(
	"/upcoming",
	validateRequest(PaginationQuerySchema),
	GetUpcomingEventsController,
);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/all",
	tags: ["Events"],
	summary: "Get all active events",
	security: [{ bearerAuth: [] }],
	responses: createApiResponse(
		z.array(EventSchema),
		"List of all active events",
	),
});
eventRouter.get("/all", authenticate, GetAllEventsController);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/admin/all",
	tags: ["Events"],
	summary: "Get all events (Admin)",
	security: [{ bearerAuth: [] }],
	responses: createApiResponse(
		z.array(
			z.object({
				event: EventSchema,
				organizer: z
					.object({
						id: z.number(),
						email: z.string().email(),
						name: z.string().nullable(),
					})
					.nullish(),
			}),
		),
		"List of all events",
	),
});
eventRouter.get(
	"/admin/all",
	authenticate,
	authorizeRoles("admin"),
	GetAdminEventsController,
);

eventRegistry.registerPath({
	method: "patch",
	path: "/api/event/admin/{id}/active",
	tags: ["Events"],
	summary: "Set event active status (Admin)",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventIdSchema.shape.params,
		body: {
			required: true,
			content: {
				"application/json": { schema: SetEventActiveSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(EventSchema, "Event updated"),
		...createApiResponse(z.null(), "Unauthorized", 401),
		...createApiResponse(z.null(), "Forbidden", 403),
		...createApiResponse(z.null(), "Event not found", 404),
	},
});
eventRouter.patch(
	"/admin/:id/active",
	authenticate,
	authorizeRoles("admin"),
	validateRequest(
		z.object({ ...EventIdSchema.shape, ...SetEventActiveSchema.shape }),
	),
	SetEventActiveAdminController,
);

// ─── GET /api/event/my ───────────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "get",
	path: "/api/event/my",
	tags: ["Events"],
	summary: "Get my paginated events (Organizer)",
	security: [{ bearerAuth: [] }],
	request: { query: PaginationQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(EventSchema),
		"List of organizer's events",
	),
});
eventRouter.get(
	"/my",
	authenticate,
	validateRequest(PaginationQuerySchema),
	GetMyEventsController,
);

// ─── GET /api/event/{id} ─────────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "get",
	path: "/api/event/{id}",
	tags: ["Events"],
	summary: "Get event by ID",
	security: [],
	request: { params: EventIdSchema.shape.params },
	responses: {
		...createApiResponse(EventSchema, "Event details"),
		...createApiResponse(z.null(), "Event not found", 404),
	},
});
eventRouter.get(
	"/:id",
	optionalAuthenticate,
	validateRequest(EventIdSchema),
	GetEventByIdController,
);

// ─── GET /api/event/{id}/attendee ───────────────────────────────────────────
eventRegistry.registerPath({
	method: "get",
	path: "/api/event/{id}/attendee",
	tags: ["Events"],
	summary: "Get event attendees (Organizer)",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdSchema.shape.params },
	responses: {
		...createApiResponse(z.array(AttendeeSchema), "List of attendees"),
		...createApiResponse(z.null(), "Event not found or unauthorized", 404),
	},
});
eventRouter.get(
	"/:id/attendee",
	authenticate,
	authorizeCollaborator("canViewRegistrations"),
	validateRequest(EventIdSchema),
	GetEventAttendeesController,
);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/{id}/badge-export",
	tags: ["Events"],
	summary: "Get bulk badge export data for organizers",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdSchema.shape.params },
	responses: {
		...createApiResponse(EventBadgeExportSchema, "Bulk badge export data"),
		...createApiResponse(z.null(), "Event not found or unauthorized", 404),
	},
});
eventRouter.get(
	"/:id/badge-export",
	authenticate,
	authorizeCollaborator("canViewRegistrations"),
	validateRequest(EventIdSchema),
	GetEventBadgeExportController,
);

eventRegistry.registerPath({
	method: "get",
	path: "/api/event/{id}/checkin-summary",
	tags: ["Events"],
	summary: "Get check-in summary for main event and sub-events",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdSchema.shape.params },
	responses: {
		...createApiResponse(EventCheckInSummarySchema, "Check-in summary"),
		...createApiResponse(z.null(), "Event not found or unauthorized", 404),
	},
});
eventRouter.get(
	"/:id/checkin-summary",
	authenticate,
	authorizeCollaborator("canCheckIn"),
	validateRequest(EventIdSchema),
	GetEventCheckInSummaryController,
);

// ─── POST /api/event ─────────────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "post",
	path: "/api/event",
	tags: ["Events"],
	summary: "Create a new event",
	security: [{ bearerAuth: [] }],
	request: {
		body: {
			content: {
				"multipart/form-data": { schema: CreateEventSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(EventSchema, "Event created", 201),
		...createApiResponse(z.null(), "Invalid input", 400),
	},
});
eventRouter.post(
	"/",
	authenticate,
	eventUploadMiddleware,
	parseEventMultipartBody,
	validateRequest(CreateEventSchema),
	CreateEventController,
);

// ─── PATCH /api/event/{id} ───────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "patch",
	path: "/api/event/{id}",
	tags: ["Events"],
	summary: "Update an event (Organizer/Collaborator)",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventIdSchema.shape.params,
		body: {
			content: {
				"multipart/form-data": { schema: UpdateEventSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(EventSchema, "Event updated"),
		...createApiResponse(z.null(), "Event not found or unauthorized", 401),
	},
});
eventRouter.patch(
	"/:id",
	authenticate,
	authorizeCollaborator("canEditEvent"),
	eventUploadMiddleware,
	parseEventMultipartBody,
	validateRequest(
		z.object({ ...EventIdSchema.shape, ...UpdateEventSchema.shape }),
	),
	UpdateEventController,
);

// ─── PATCH /api/event/{id}/status ───────────────────────────────────────────
eventRegistry.registerPath({
	method: "patch",
	path: "/api/event/{id}/status",
	tags: ["Events"],
	summary: "Update event status (Organizer/Collaborator)",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventIdSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: UpdateEventStatusSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(EventSchema, "Status updated"),
		...createApiResponse(z.null(), "Event not found or unauthorized", 401),
	},
});
eventRouter.patch(
	"/:id/status",
	authenticate,
	authorizeCollaborator("canEditEvent"),
	validateRequest(
		z.object({ ...EventIdSchema.shape, ...UpdateEventStatusSchema.shape }),
	),
	UpdateEventStatusController,
);

// ─── DELETE /api/event/{id} ──────────────────────────────────────────────────
eventRegistry.registerPath({
	method: "delete",
	path: "/api/event/{id}",
	tags: ["Events"],
	summary: "Soft delete an event",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdSchema.shape.params },
	responses: {
		...createApiResponse(z.null(), "Event deleted"),
		...createApiResponse(z.null(), "Event not found", 404),
	},
});
eventRouter.delete(
	"/:id",
	authenticate,
	validateRequest(EventIdSchema),
	DeleteEventController,
);
