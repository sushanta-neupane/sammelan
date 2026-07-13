import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "@/api/auth/auth.middleware";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";
import {
	EsewaSubscriptionFailureController,
	EsewaSubscriptionSuccessController,
	GetMyPlanController,
	UpgradeToPremiumController,
} from "./subscription.controller";
import {
	EsewaSubscriptionCallbackSchema,
	MyPlanSchema,
	SubscriptionPaymentParamsSchema,
} from "./subscription.schema";

export const subscriptionRegistry = new OpenAPIRegistry();
export const subscriptionRouter: ExpressRouter = ExpressRouter();

subscriptionRegistry.registerPath({
	method: "get",
	path: "/api/subscriptions/me",
	tags: ["Subscriptions"],
	summary: "Get current user's plan and usage",
	security: [{ bearerAuth: [] }],
	responses: createApiResponse(MyPlanSchema, "Current plan"),
});

subscriptionRouter.get("/subscriptions/me", authenticate, GetMyPlanController);

subscriptionRegistry.registerPath({
	method: "post",
	path: "/api/subscriptions/upgrade",
	tags: ["Subscriptions"],
	summary: "Initiate Premium upgrade via eSewa",
	security: [{ bearerAuth: [] }],
	responses: createApiResponse(z.unknown(), "eSewa form payload"),
});

subscriptionRouter.post(
	"/subscriptions/upgrade",
	authenticate,
	UpgradeToPremiumController,
);

subscriptionRouter.get(
	"/subscriptions/esewa/:paymentId/success",
	validateRequest(
		z.object({
			params: SubscriptionPaymentParamsSchema.shape.params,
			query: EsewaSubscriptionCallbackSchema.shape.query,
		}),
	),
	EsewaSubscriptionSuccessController,
);

subscriptionRouter.get(
	"/subscriptions/esewa/success",
	validateRequest(EsewaSubscriptionCallbackSchema),
	EsewaSubscriptionSuccessController,
);

subscriptionRouter.get(
	"/subscriptions/esewa/:paymentId/failure",
	validateRequest(
		z.object({
			params: SubscriptionPaymentParamsSchema.shape.params,
			query: EsewaSubscriptionCallbackSchema.shape.query,
		}),
	),
	EsewaSubscriptionFailureController,
);

subscriptionRouter.get(
	"/subscriptions/esewa/failure",
	validateRequest(EsewaSubscriptionCallbackSchema),
	EsewaSubscriptionFailureController,
);
