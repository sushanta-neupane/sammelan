import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "../../common/utils/httpHandlers";
import { authenticate } from "../auth/auth.middleware";
import { collaboratorController } from "./collaborator.controller";
import {
	CollaboratorParamsSchema,
	CollaboratorSchema,
	CollaboratorUserParamsSchema,
	CreateCollaboratorSchema,
	UpdateCollaboratorSchema,
} from "./collaborator.schema";

export const collaboratorRegistry = new OpenAPIRegistry();
export const collaboratorRouter: ExpressRouter = ExpressRouter();

// ─── GET /api/collaborator/{eventId} ───────────────────────────────────────
collaboratorRegistry.registerPath({
	method: "get",
	path: "/api/collaborator/{eventId}",
	tags: ["Collaborator"],
	summary: "Get all collaborators for an event",
	security: [{ bearerAuth: [] }],
	request: { params: CollaboratorParamsSchema.shape.params },
	responses: createApiResponse(
		z.array(CollaboratorSchema),
		"List of collaborators",
	),
});
collaboratorRouter.get(
	"/:eventId",
	authenticate,
	validateRequest(CollaboratorParamsSchema),
	collaboratorController.getCollaborators,
);

// ─── POST /api/collaborator/{eventId} ──────────────────────────────────────
collaboratorRegistry.registerPath({
	method: "post",
	path: "/api/collaborator/{eventId}",
	tags: ["Collaborator"],
	summary: "Add a collaborator to an event",
	security: [{ bearerAuth: [] }],
	request: {
		params: CollaboratorParamsSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: CreateCollaboratorSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(CollaboratorSchema, "Collaborator added", 201),
		...createApiResponse(z.null(), "Unauthorized or Event not found", 403),
	},
});
collaboratorRouter.post(
	"/:eventId",
	authenticate,
	validateRequest(
		z.object({
			...CollaboratorParamsSchema.shape,
			...CreateCollaboratorSchema.shape,
		}),
	),
	collaboratorController.addCollaborator,
);

// ─── PUT /api/collaborator/{eventId}/{userId} ──────────────────────────────
collaboratorRegistry.registerPath({
	method: "put",
	path: "/api/collaborator/{eventId}/{userId}",
	tags: ["Collaborator"],
	summary: "Update collaborator permissions",
	security: [{ bearerAuth: [] }],
	request: {
		params: CollaboratorUserParamsSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: UpdateCollaboratorSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(CollaboratorSchema, "Collaborator updated"),
		...createApiResponse(z.null(), "Collaborator not found", 404),
	},
});
collaboratorRouter.put(
	"/:eventId/:userId",
	authenticate,
	validateRequest(
		z.object({
			...CollaboratorUserParamsSchema.shape,
			...UpdateCollaboratorSchema.shape,
		}),
	),
	collaboratorController.updateCollaborator,
);

// ─── DELETE /api/collaborator/{eventId}/{userId} ───────────────────────────
collaboratorRegistry.registerPath({
	method: "delete",
	path: "/api/collaborator/{eventId}/{userId}",
	tags: ["Collaborator"],
	summary: "Remove a collaborator",
	security: [{ bearerAuth: [] }],
	request: { params: CollaboratorUserParamsSchema.shape.params },
	responses: {
		...createApiResponse(z.null(), "Collaborator removed"),
		...createApiResponse(z.null(), "Collaborator not found", 404),
	},
});
collaboratorRouter.delete(
	"/:eventId/:userId",
	authenticate,
	validateRequest(CollaboratorUserParamsSchema),
	collaboratorController.removeCollaborator,
);
