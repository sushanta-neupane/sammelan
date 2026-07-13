import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "@/api/auth/auth.middleware";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";
import {
	AssignRegistrationSubEventsController,
	CreateSubEventController,
	DeleteSubEventController,
	GetEventSubEventsController,
	GetRegistrationSubEventsController,
	GetSubEventPassQrImageController,
	ScanSubEventPassController,
	UpdateSubEventController,
} from "./sub-event.controller";
import {
	AssignRegistrationSubEventsSchema,
	CreateSubEventSchema,
	EventSubEventsParamsSchema,
	RegistrationIdParamsSchema,
	RegistrationSubEventSchema,
	SubEventPassIdParamsSchema,
	ScanSubEventPassResponseSchema,
	ScanSubEventPassSchema,
	SubEventIdParamsSchema,
	SubEventListQuerySchema,
	SubEventSchema,
	UpdateSubEventSchema,
} from "./sub-event.schema";

export const subEventRegistry = new OpenAPIRegistry();
export const subEventRouter: ExpressRouter = ExpressRouter();

subEventRegistry.registerPath({
	method: "post",
	path: "/api/event/{eventId}/sub-events",
	tags: ["Sub Events"],
	summary: "Create a sub-event for an event",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventSubEventsParamsSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: CreateSubEventSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(SubEventSchema, "Sub-event created", 201),
		...createApiResponse(z.null(), "Unauthorized or event not found", 403),
	},
});
subEventRouter.post(
	"/event/:eventId/sub-events",
	authenticate,
	validateRequest(
		z.object({
			...EventSubEventsParamsSchema.shape,
			...CreateSubEventSchema.shape,
		}),
	),
	CreateSubEventController,
);

subEventRegistry.registerPath({
	method: "get",
	path: "/api/event/{eventId}/sub-events",
	tags: ["Sub Events"],
	summary: "List event sub-events",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventSubEventsParamsSchema.shape.params,
		query: SubEventListQuerySchema.shape.query,
	},
	responses: createApiResponse(z.array(SubEventSchema), "Sub-events"),
});
subEventRouter.get(
	"/event/:eventId/sub-events",
	authenticate,
	validateRequest(
		z.object({
			...EventSubEventsParamsSchema.shape,
			...SubEventListQuerySchema.shape,
		}),
	),
	GetEventSubEventsController,
);

subEventRegistry.registerPath({
	method: "patch",
	path: "/api/sub-events/{subEventId}",
	tags: ["Sub Events"],
	summary: "Update a sub-event",
	security: [{ bearerAuth: [] }],
	request: {
		params: SubEventIdParamsSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: UpdateSubEventSchema.shape.body },
			},
		},
	},
	responses: createApiResponse(SubEventSchema, "Updated sub-event"),
});
subEventRouter.patch(
	"/sub-events/:subEventId",
	authenticate,
	validateRequest(
		z.object({
			...SubEventIdParamsSchema.shape,
			...UpdateSubEventSchema.shape,
		}),
	),
	UpdateSubEventController,
);

subEventRegistry.registerPath({
	method: "delete",
	path: "/api/sub-events/{subEventId}",
	tags: ["Sub Events"],
	summary: "Deactivate a sub-event",
	security: [{ bearerAuth: [] }],
	request: { params: SubEventIdParamsSchema.shape.params },
	responses: createApiResponse(SubEventSchema, "Deactivated sub-event"),
});
subEventRouter.delete(
	"/sub-events/:subEventId",
	authenticate,
	validateRequest(SubEventIdParamsSchema),
	DeleteSubEventController,
);

subEventRegistry.registerPath({
	method: "post",
	path: "/api/registrations/{registrationId}/sub-events",
	tags: ["Sub Events"],
	summary: "Assign sub-events to a registration",
	security: [{ bearerAuth: [] }],
	request: {
		params: RegistrationIdParamsSchema.shape.params,
		body: {
			content: {
				"application/json": {
					schema: AssignRegistrationSubEventsSchema.shape.body,
				},
			},
		},
	},
	responses: createApiResponse(
		z.array(RegistrationSubEventSchema),
		"Assigned registration sub-events",
	),
});
subEventRouter.post(
	"/registrations/:registrationId/sub-events",
	authenticate,
	validateRequest(
		z.object({
			...RegistrationIdParamsSchema.shape,
			...AssignRegistrationSubEventsSchema.shape,
		}),
	),
	AssignRegistrationSubEventsController,
);

subEventRegistry.registerPath({
	method: "get",
	path: "/api/registrations/{registrationId}/sub-events",
	tags: ["Sub Events"],
	summary: "Get sub-events assigned to a registration",
	security: [{ bearerAuth: [] }],
	request: { params: RegistrationIdParamsSchema.shape.params },
	responses: createApiResponse(
		z.array(RegistrationSubEventSchema),
		"Registration sub-events",
	),
});
subEventRouter.get(
	"/registrations/:registrationId/sub-events",
	authenticate,
	validateRequest(RegistrationIdParamsSchema),
	GetRegistrationSubEventsController,
);

subEventRegistry.registerPath({
	method: "post",
	path: "/api/sub-event-passes/scan",
	tags: ["Sub Events"],
	summary: "Scan a sub-event pass",
	security: [{ bearerAuth: [] }],
	request: {
		body: {
			content: {
				"application/json": { schema: ScanSubEventPassSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(
			ScanSubEventPassResponseSchema,
			"Sub-event pass scan result",
		),
		...createApiResponse(z.null(), "Invalid scan", 400),
	},
});
subEventRouter.post(
	"/sub-event-passes/scan",
	authenticate,
	validateRequest(ScanSubEventPassSchema),
	ScanSubEventPassController,
);

subEventRegistry.registerPath({
	method: "get",
	path: "/api/sub-event-passes/{passId}/qr-image",
	tags: ["Sub Events"],
	summary: "Get a sub-event pass QR image",
	security: [{ bearerAuth: [] }],
	request: { params: SubEventPassIdParamsSchema.shape.params },
	responses: {
		200: {
			description: "Sub-event pass QR image",
			content: {
				"image/png": {
					schema: {
						type: "string",
						format: "binary",
					},
				},
			},
		},
		...createApiResponse(z.null(), "Sub-event pass not found", 404),
		...createApiResponse(z.null(), "Unauthorized", 401),
	},
});
subEventRouter.get(
	"/sub-event-passes/:passId/qr-image",
	authenticate,
	validateRequest(SubEventPassIdParamsSchema),
	GetSubEventPassQrImageController,
);
