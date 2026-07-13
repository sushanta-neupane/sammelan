import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { ParamsSchema } from "@/common/models/commonSchema";
import { EventSchema } from "../event/event.schema";

extendZodWithOpenApi(z);

// Base Wishlist Object for documentation
export const WishlistSchema = z
	.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		userId: z.number().openapi({ example: 1 }),
		createdAt: z.string().datetime(),
	})
	.openapi("Wishlist");

// Wishlist with Event details
export const WishlistWithEventSchema = WishlistSchema.extend({
	event: EventSchema,
}).openapi("WishlistWithEvent");

// Path Parameters
export const WishlistParamsSchema = ParamsSchema(
	z.object({
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

export type WishlistParamsType = z.infer<typeof WishlistParamsSchema>["params"];
