import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const EventStatus = z.enum(["draft", "published", "cancelled", "completed"]);

// Base Event Object for documentation
const EventSchema = z.object({
  id: z.string().uuid().openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
  organizerId: z.number().openapi({ example: 1 }),
  title: z.string().openapi({ example: "Tech Conference 2026" }),
  description: z.string().nullish().openapi({ example: "The biggest tech conference of the year." }),
  location: z.string().nullish().openapi({ example: "Kathmandu, Nepal" }),
  startAt: z.string().datetime().openapi({ example: "2026-03-01T09:00:00Z" }),
  endAt: z.string().datetime().openapi({ example: "2026-03-01T17:00:00Z" }),
  thumbnail: z.string().url().nullish().openapi({ example: "https://example.com/thumb.jpg" }),
  coverImage: z.string().url().nullish().openapi({ example: "https://example.com/cover.jpg" }),
  meta: z.object({
    tags: z.array(z.string()).optional(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
  }).nullish(),
  status: EventStatus.openapi({ example: "draft" }),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  isActive: z.boolean(),
}).openapi("Event");

// Create Event
export const CreateEventSchema = BodySchema(
  z.object({
    title: z.string().min(1).openapi({ example: "Tech Conference 2026" }),
    description: z.string().optional().openapi({ example: "The biggest tech conference of the year." }),
    location: z.string().optional().openapi({ example: "Kathmandu, Nepal" }),
    startAt: z.string().datetime().openapi({ example: "2026-03-01T09:00:00Z" }),
    endAt: z.string().datetime().openapi({ example: "2026-03-01T17:00:00Z" }),
    thumbnail: z.string().url().optional().openapi({ example: "https://example.com/thumb.jpg" }),
    coverImage: z.string().url().optional().openapi({ example: "https://example.com/cover.jpg" }),
    meta: z.object({
      tags: z.array(z.string()).optional(),
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
    }).optional(),
  })
);

// Update Event
export const UpdateEventSchema = BodySchema(
  z.object({
    title: z.string().min(1).optional(),
    description: z.string().optional(),
    location: z.string().optional(),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    thumbnail: z.string().url().optional(),
    coverImage: z.string().url().optional(),
    meta: z.object({
      tags: z.array(z.string()).optional(),
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
    }).optional(),
  })
);

// Path Parameters
export const EventIdSchema = ParamsSchema(
  z.object({
    id: z.string().uuid().openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
  })
);

// Update Status Schema
export const UpdateEventStatusSchema = BodySchema(
  z.object({
    status: EventStatus,
  })
);

export type CreateEventType = z.infer<typeof CreateEventSchema>["body"];
export type UpdateEventType = z.infer<typeof UpdateEventSchema>["body"];
export type EventIdType = z.infer<typeof EventIdSchema>["params"];
export type UpdateEventStatusType = z.infer<typeof UpdateEventStatusSchema>["body"];

export { EventSchema };
