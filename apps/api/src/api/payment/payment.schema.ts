import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { ParamsSchema, QuerySchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const PaymentMethodSchema = z.enum(["esewa", "pay_at_event"]);
export const PaymentStatusSchema = z.enum([
	"initiated",
	"pending",
	"completed",
	"failed",
	"cancelled",
]);

export const PaymentSchema = z
	.object({
		id: z.string().uuid(),
		eventId: z.string().uuid(),
		registrationId: z.string().uuid().nullable(),
		userId: z.number(),
		method: PaymentMethodSchema,
		status: PaymentStatusSchema,
		amount: z.number().int(),
		platformCommissionRate: z.number().optional(),
		platformCommission: z.number().int().optional(),
		netAmount: z.number().int().optional(),
		currency: z.string(),
		transactionUuid: z.string(),
		transactionCode: z.string().nullable(),
		providerReference: z.string().nullable(),
		paidAt: z.string().datetime().nullable(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
		userName: z.string().nullable().optional(),
		userEmail: z.string().email().optional(),
		registrationStatus: z.string().optional(),
		meta: z
			.object({
				eventAmount: z.number().optional(),
				subEventAmount: z.number().optional(),
				selectedSubEventIds: z.array(z.string().uuid()).optional(),
			})
			.nullable()
			.optional(),
	})
	.openapi("EventPayment");

export const EventIdPaymentsSchema = ParamsSchema(
	z.object({
		eventId: z.string().uuid(),
	}),
);

export const PaymentIdSchema = ParamsSchema(
	z.object({
		paymentId: z.string().uuid(),
	}),
);

export const EsewaCallbackParamsSchema = ParamsSchema(
	z.object({
		paymentId: z.string().uuid(),
	}),
);

export const EsewaCallbackSchema = QuerySchema(
	z.object({
		localPaymentId: z.union([z.string(), z.array(z.string())]).optional(),
		paymentId: z.union([z.string(), z.array(z.string())]).optional(),
		data: z.string().optional(),
	}),
);

export type EventIdPaymentsType = z.infer<
	typeof EventIdPaymentsSchema
>["params"];
export type PaymentIdType = z.infer<typeof PaymentIdSchema>["params"];
export type EsewaCallbackParamsType = z.infer<
	typeof EsewaCallbackParamsSchema
>["params"];
export type EsewaCallbackType = z.infer<typeof EsewaCallbackSchema>["query"];
