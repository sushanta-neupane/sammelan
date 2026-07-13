import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "@/api/auth/auth.middleware";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";
import {
	EsewaFailureRedirectController,
	EsewaSuccessRedirectController,
	GetEventPaymentsController,
	SettleOfflinePaymentController,
} from "./payment.controller";
import {
	EsewaCallbackParamsSchema,
	EsewaCallbackSchema,
	EventIdPaymentsSchema,
	PaymentIdSchema,
	PaymentSchema,
} from "./payment.schema";

export const paymentRegistry = new OpenAPIRegistry();
export const paymentRouter: ExpressRouter = ExpressRouter();

paymentRegistry.registerPath({
	method: "get",
	path: "/api/event/{eventId}/payments",
	tags: ["Payments"],
	summary: "Get payments for an event",
	security: [{ bearerAuth: [] }],
	request: { params: EventIdPaymentsSchema.shape.params },
	responses: createApiResponse(z.array(PaymentSchema), "Event payments"),
});
paymentRouter.get(
	"/event/:eventId/payments",
	authenticate,
	validateRequest(EventIdPaymentsSchema),
	GetEventPaymentsController,
);

paymentRegistry.registerPath({
	method: "patch",
	path: "/api/payments/{paymentId}/settle",
	tags: ["Payments"],
	summary: "Mark a pay-at-event payment as paid",
	security: [{ bearerAuth: [] }],
	request: { params: PaymentIdSchema.shape.params },
	responses: createApiResponse(PaymentSchema, "Payment settled"),
});

paymentRouter.patch(
	"/payments/:paymentId/settle",
	authenticate,
	validateRequest(PaymentIdSchema),
	SettleOfflinePaymentController,
);

paymentRouter.get(
	"/payments/esewa/:paymentId/success",
	validateRequest(
		z.object({
			params: EsewaCallbackParamsSchema.shape.params,
			query: EsewaCallbackSchema.shape.query,
		}),
	),
	EsewaSuccessRedirectController,
);

paymentRouter.get(
	"/payments/esewa/success",
	validateRequest(EsewaCallbackSchema),
	EsewaSuccessRedirectController,
);

paymentRouter.get(
	"/payments/esewa/:paymentId/failure",
	validateRequest(
		z.object({
			params: EsewaCallbackParamsSchema.shape.params,
			query: EsewaCallbackSchema.shape.query,
		}),
	),
	EsewaFailureRedirectController,
);

paymentRouter.get(
	"/payments/esewa/failure",
	validateRequest(EsewaCallbackSchema),
	EsewaFailureRedirectController,
);
