import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "@/api/auth/auth.middleware";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";

import {
	CreateQuestionController,
	DeleteQuestionController,
	GetQuestionsController,
	UpdateQuestionController,
} from "./question.controller";

import {
	CreateQuestionSchema,
	EventIdSchema,
	QuestionIdSchema,
	QuestionSchema,
} from "./question.schema";

export const questionRegistry = new OpenAPIRegistry();
export const questionRouter: ExpressRouter = ExpressRouter();

// ─── GET /api/event/{eventId}/questions ──────────────────────────────────────
questionRegistry.registerPath({
	method: "get",
	path: "/api/event/{eventId}/questions",
	tags: ["Event Registration Questions"],
	summary: "Get registration questions for an event",
	security: [],
	request: { params: EventIdSchema.shape.params },
	responses: createApiResponse(z.array(QuestionSchema), "List of questions"),
});
questionRouter.get(
	"/:eventId/questions",
	validateRequest(EventIdSchema),
	GetQuestionsController,
);

// ─── POST /api/event/{eventId}/questions ─────────────────────────────────────
questionRegistry.registerPath({
	method: "post",
	path: "/api/event/{eventId}/questions",
	tags: ["Event Registration Questions"],
	summary: "Create a registration question for an event",
	security: [{ bearerAuth: [] }],
	request: {
		params: EventIdSchema.shape.params,
		body: {
			content: {
				"application/json": { schema: CreateQuestionSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(QuestionSchema, "Question created", 201),
		...createApiResponse(z.null(), "Event not found", 404),
		...createApiResponse(z.null(), "Unauthorized", 403),
	},
});
questionRouter.post(
	"/:eventId/questions",
	authenticate,

	validateRequest(
		z.object({ ...EventIdSchema.shape, ...CreateQuestionSchema.shape }),
	),
	CreateQuestionController,
);

// ─── PATCH /api/event/{eventId}/questions/{questionId} ───────────────────────
questionRegistry.registerPath({
	method: "patch",
	path: "/api/event/{eventId}/questions/{questionId}",
	tags: ["Event Registration Questions"],
	summary: "Update a registration question",
	security: [{ bearerAuth: [] }],
	request: {
		params: z.object({
			...EventIdSchema.shape.params.shape,
			...QuestionIdSchema.shape.params.shape,
		}),
		body: {
			content: {
				"application/json": { schema: CreateQuestionSchema.shape.body },
			},
		},
	},
	responses: {
		...createApiResponse(QuestionSchema, "Question updated"),
		...createApiResponse(z.null(), "Question not found", 404),
		...createApiResponse(z.null(), "Unauthorized", 403),
	},
});
questionRouter.patch(
	"/:eventId/questions/:questionId",
	authenticate,

	validateRequest(
		z.object({ ...EventIdSchema.shape, ...QuestionIdSchema.shape }),
	),
	UpdateQuestionController,
);

// ─── DELETE /api/event/{eventId}/questions/{questionId} ──────────────────────
questionRegistry.registerPath({
	method: "delete",
	path: "/api/event/{eventId}/questions/{questionId}",
	tags: ["Event Registration Questions"],
	summary: "Delete a registration question",
	security: [{ bearerAuth: [] }],
	request: {
		params: z.object({
			...EventIdSchema.shape.params.shape,
			...QuestionIdSchema.shape.params.shape,
		}),
	},
	responses: {
		...createApiResponse(z.null(), "Question deleted"),
		...createApiResponse(z.null(), "Question not found", 404),
		...createApiResponse(z.null(), "Unauthorized", 403),
	},
});
questionRouter.delete(
	"/:eventId/questions/:questionId",
	authenticate,
	validateRequest(
		z.object({ ...EventIdSchema.shape, ...QuestionIdSchema.shape }),
	),
	DeleteQuestionController,
);
