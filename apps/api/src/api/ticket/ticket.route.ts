import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";

import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "../../common/utils/httpHandlers";
import { authenticate } from "../auth/auth.middleware";
import {
	CheckInTicketController,
	GetTicketByIdController,
	GetTicketQrImageController,
	UpdateTicketController,
} from "./ticket.controller";
import {
	CheckInTicketSchema,
	TicketIdSchema,
	TicketSchema,
	UpdateTicketSchema,
} from "./ticket.schema";

export const ticketRegistry = new OpenAPIRegistry();
export const ticketRouter: ExpressRouter = ExpressRouter();

// ─── POST /api/ticket/check-in ───────────────────────────────────────────────
ticketRegistry.registerPath({
	method: "post",
	path: "/api/ticket/check-in",
	tags: ["Tickets"],
	summary: "Check in a ticket via QR token",
	security: [{ bearerAuth: [] }],
	request: {
		body: {
			content: {
				"application/json": { schema: CheckInTicketSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(TicketSchema, "Ticket checked in successfully"),
		...createApiResponse(
			z.null(),
			"Invalid token or ticket already checked in",
			400,
		),
	},
});
ticketRouter.post(
	"/check-in",
	authenticate,
	validateRequest(CheckInTicketSchema),
	CheckInTicketController,
);

// ─── GET /api/ticket/{id} ────────────────────────────────────────────────────
ticketRegistry.registerPath({
	method: "get",
	path: "/api/ticket/{id}",
	tags: ["Tickets"],
	summary: "Get ticket details by ID",
	security: [{ bearerAuth: [] }],
	request: { params: TicketIdSchema.shape.params },
	responses: {
		...createApiResponse(TicketSchema, "Ticket details"),
		...createApiResponse(z.null(), "Ticket not found", 404),
	},
});
ticketRouter.get(
	"/:id/qr-image",
	authenticate,
	validateRequest(TicketIdSchema),
	GetTicketQrImageController,
);

ticketRouter.get(
	"/:id",
	authenticate,
	validateRequest(TicketIdSchema),
	GetTicketByIdController,
);

// ─── PATCH /api/ticket/{id} ──────────────────────────────────────────────────
ticketRegistry.registerPath({
	method: "patch",
	path: "/api/ticket/{id}",
	tags: ["Tickets"],
	summary: "Update ticket details (status or type)",
	security: [{ bearerAuth: [] }],
	request: {
		params: TicketIdSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: UpdateTicketSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(TicketSchema, "Ticket updated"),
		...createApiResponse(z.null(), "Ticket not found", 404),
	},
});
ticketRouter.patch(
	"/:id",
	authenticate,
	validateRequest(
		z.object({ ...TicketIdSchema.shape, ...UpdateTicketSchema.shape }),
	),
	UpdateTicketController,
);
