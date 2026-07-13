import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "@/api/auth/auth.middleware";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";

import {
	CancelRegistrationController,
	GetMyRegistrationsController,
	GetRegistrationsByEventController,
	RegisterForEventController,
} from "./registration.controller";

import {
	CreateRegistrationSchema,
	EventIdSchema,
	RegistrationIdSchema,
	RegistrationSchema,
} from "./registration.schema";

export const registrationRegistry = new OpenAPIRegistry();
export const registrationRouter: ExpressRouter = ExpressRouter();

// ─── GET /api/event/registrations/my-registrations ──────────────────────────
registrationRegistry.registerPath({
	method: "get",
	path: "/api/event/registrations/my-registrations",
	tags: ["Event Registrations"],
	summary: "Get my registrations",
	security: [{ bearerAuth: [] }],
	responses: createApiResponse(
		z.array(RegistrationSchema),
		"List of my registrations",
	),
});
registrationRouter.get(
	"/registrations/my-registrations",
	authenticate,
	GetMyRegistrationsController,
);

// ─── GET /api/event/{eventId}/registrations ──────────────────────────────────
registrationRegistry.registerPath({
	method: "get",
	path: "/api/event/{eventId}/registrations",
	tags: ["Event Registrations"],
	summary: "Get registrations for an event",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdSchema.shape.params },
	responses: createApiResponse(
		z.array(RegistrationSchema),
		"List of registrations",
	),
});
registrationRouter.get(
	"/:eventId/registrations",
	authenticate,
	validateRequest(EventIdSchema),
	GetRegistrationsByEventController,
);

// ─── POST /api/event/{eventId}/register ──────────────────────────────────────
registrationRegistry.registerPath({
	method: "post",
	path: "/api/event/{eventId}/register",
	tags: ["Event Registrations"],
	summary: "Register for an event",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventIdSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: CreateRegistrationSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(RegistrationSchema, "Registration created", 201),
		...createApiResponse(z.null(), "Event not found", 404),
		...createApiResponse(z.null(), "Already registered", 400),
	},
});
registrationRouter.post(
	"/:eventId/register",
	authenticate,
	validateRequest(
		z.object({ ...EventIdSchema.shape, ...CreateRegistrationSchema.shape }),
	),
	RegisterForEventController,
);

// ─── PATCH /api/event/registrations/{registrationId}/cancel ──────────────────
registrationRegistry.registerPath({
	method: "patch",
	path: "/api/event/registrations/{registrationId}/cancel",
	tags: ["Event Registrations"],
	summary: "Cancel a registration",
	security: [{ bearerAuth: [] }],
	request: { params: RegistrationIdSchema.shape.params },
	responses: {
		...createApiResponse(RegistrationSchema, "Registration cancelled"),
		...createApiResponse(z.null(), "Registration not found", 404),
		...createApiResponse(z.null(), "Unauthorized", 403),
	},
});
registrationRouter.patch(
	"/registrations/:registrationId/cancel",
	authenticate,
	validateRequest(RegistrationIdSchema),
	CancelRegistrationController,
);
