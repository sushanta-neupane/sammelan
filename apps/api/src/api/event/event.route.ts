import { Router as ExpressRouter } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "../../common/utils/httpHandlers";
import { authenticate } from "../auth/auth.middleware";
import { authorizeRoles } from "../auth/authorize.middleware";
import {
  CreateEventController,
  GetEventByIdController,
  GetMyEventsController,
  GetPublishedEventsController,
  GetUpcomingEventsController,
  UpdateEventController,
  UpdateEventStatusController,
  DeleteEventController,
} from "./event.controller";
import {
  CreateEventSchema,
  UpdateEventSchema,
  EventIdSchema,
  UpdateEventStatusSchema,
  EventSchema,
} from "./event.schema";

export const eventRegistry = new OpenAPIRegistry();
export const eventRouter: ExpressRouter = ExpressRouter();

// ─── Path Registration Helpers ───────────────────────────────────────────────

// ─── GET /api/event/published ────────────────────────────────────────────────
eventRegistry.registerPath({
  method: "get",
  path: "/api/event/published",
  tags: ["Events"],
  summary: "Get all published events",
  security: [],
  responses: createApiResponse(z.array(EventSchema), "List of published events"),
});
eventRouter.get("/published", GetPublishedEventsController);

// ─── GET /api/event/upcoming ─────────────────────────────────────────────────
eventRegistry.registerPath({
  method: "get",
  path: "/api/event/upcoming",
  tags: ["Events"],
  summary: "Get upcoming events",
  security: [],
  responses: createApiResponse(z.array(EventSchema), "List of upcoming events"),
});
eventRouter.get("/upcoming", GetUpcomingEventsController);

// ─── GET /api/event/my ───────────────────────────────────────────────────────
eventRegistry.registerPath({
  method: "get",
  path: "/api/event/my",
  tags: ["Events"],
  summary: "Get my events (Organizer)",
  security: [{ bearerAuth: [] }],
  responses: createApiResponse(z.array(EventSchema), "List of organizer's events"),
});
eventRouter.get("/my", authenticate, authorizeRoles("organizer", "admin"), GetMyEventsController);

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
eventRouter.get("/:id", validateRequest(EventIdSchema), GetEventByIdController);

// ─── POST /api/event ─────────────────────────────────────────────────────────
eventRegistry.registerPath({
  method: "post",
  path: "/api/event",
  tags: ["Events"],
  summary: "Create a new event",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { "application/json": { schema: CreateEventSchema.shape.body } },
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
  authorizeRoles("organizer", "admin"),
  validateRequest(CreateEventSchema),
  CreateEventController
);

// ─── PATCH /api/event/{id} ───────────────────────────────────────────────────
eventRegistry.registerPath({
  method: "patch",
  path: "/api/event/{id}",
  tags: ["Events"],
  summary: "Update an event",
  security: [{ bearerAuth: [] }],
  request: {
    params: EventIdSchema.shape.params,
    body: {
      content: { "application/json": { schema: UpdateEventSchema.shape.body } },
    },
  },
  responses: {
    ...createApiResponse(EventSchema, "Event updated"),
    ...createApiResponse(z.null(), "Event not found", 404),
  },
});
eventRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("organizer", "admin"),
  validateRequest(z.object({ ...EventIdSchema.shape, ...UpdateEventSchema.shape })),
  UpdateEventController
);

// ─── PATCH /api/event/{id}/status ───────────────────────────────────────────
eventRegistry.registerPath({
  method: "patch",
  path: "/api/event/{id}/status",
  tags: ["Events"],
  summary: "Update event status",
  security: [{ bearerAuth: [] }],
  request: {
    params: EventIdSchema.shape.params,
    body: {
      content: { "application/json": { schema: UpdateEventStatusSchema.shape.body } },
    },
  },
  responses: {
    ...createApiResponse(EventSchema, "Status updated"),
    ...createApiResponse(z.null(), "Event not found", 404),
  },
});
eventRouter.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("organizer", "admin"),
  validateRequest(z.object({ ...EventIdSchema.shape, ...UpdateEventStatusSchema.shape })),
  UpdateEventStatusController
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
  authorizeRoles("organizer", "admin"),
  validateRequest(EventIdSchema),
  DeleteEventController
);