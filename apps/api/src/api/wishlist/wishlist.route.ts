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
import { authenticate } from "../auth/auth.middleware";
import { wishlistController } from "./wishlist.controller";
import {
	WishlistParamsSchema,
	WishlistSchema,
	WishlistWithEventSchema,
} from "./wishlist.schema";

export const wishlistRegistry = new OpenAPIRegistry();
export const wishlistRouter: ExpressRouter = ExpressRouter();

// ─── GET /api/wishlist ───────────────────────────────────────────────────────
wishlistRegistry.registerPath({
	method: "get",
	path: "/api/wishlist",
	tags: ["Wishlist"],
	summary: "Get my paginated wishlist",
	security: [{ bearerAuth: [] }],
	request: { query: PaginationQueryObjectSchema },
	responses: createApiResponse(
		PaginatedResultSchema(WishlistWithEventSchema),
		"List of wishlisted events",
	),
});
wishlistRouter.get(
	"/",
	authenticate,
	validateRequest(PaginationQuerySchema),
	wishlistController.getUserWishlist,
);

// ─── POST /api/wishlist/{eventId} ───────────────────────────────────────────
wishlistRegistry.registerPath({
	method: "post",
	path: "/api/wishlist/{eventId}",
	tags: ["Wishlist"],
	summary: "Add event to wishlist",
	security: [{ bearerAuth: [] }],
	request: { params: WishlistParamsSchema.shape.params },
	responses: {
		...createApiResponse(WishlistSchema, "Event added to wishlist", 201),
		...createApiResponse(z.null(), "Event not found", 404),
	},
});

wishlistRouter.post(
	"/:eventId",
	authenticate,
	validateRequest(WishlistParamsSchema),
	wishlistController.addToWishlist,
);

// ─── DELETE /api/wishlist/{eventId} ─────────────────────────────────────────
wishlistRegistry.registerPath({
	method: "delete",
	path: "/api/wishlist/{eventId}",
	tags: ["Wishlist"],
	summary: "Remove event from wishlist",
	security: [{ bearerAuth: [] }],
	request: { params: WishlistParamsSchema.shape.params },
	responses: {
		...createApiResponse(z.null(), "Event removed from wishlist"),
		...createApiResponse(z.null(), "Event not found in wishlist", 404),
	},
});
wishlistRouter.delete(
	"/:eventId",
	authenticate,
	validateRequest(WishlistParamsSchema),
	wishlistController.removeFromWishlist,
);
