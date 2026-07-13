import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const UpgradePlanBodySchema = z.object({
	body: z
		.object({
			plan: z.literal("premium").default("premium"),
		})
		.default({ plan: "premium" }),
});

export const SubscriptionPaymentParamsSchema = z.object({
	params: z.object({
		paymentId: z.string().uuid(),
	}),
});

export const EsewaSubscriptionCallbackSchema = z.object({
	query: z
		.object({
			data: z.string().optional(),
			localPaymentId: z.union([z.string(), z.array(z.string())]).optional(),
			paymentId: z.union([z.string(), z.array(z.string())]).optional(),
			reason: z.string().optional(),
		})
		.passthrough(),
});

export type UpgradePlanBodyType = z.infer<typeof UpgradePlanBodySchema>["body"];
export type SubscriptionPaymentParamsType = z.infer<
	typeof SubscriptionPaymentParamsSchema
>["params"];
export type EsewaSubscriptionCallbackType = z.infer<
	typeof EsewaSubscriptionCallbackSchema
>["query"];

export const PlanLimitsSchema = z.object({
	maxEvents: z.number(),
	maxAttendeesPerEvent: z.number(),
});

export const MyPlanSchema = z.object({
	plan: z.enum(["free", "premium"]),
	effectivePlan: z.enum(["free", "premium"]),
	planExpiresAt: z.string().nullable(),
	usage: z.object({
		activeEvents: z.number(),
	}),
	limits: PlanLimitsSchema,
	pricing: z.object({
		premiumPriceNpr: z.number(),
		durationDays: z.number(),
	}),
});
