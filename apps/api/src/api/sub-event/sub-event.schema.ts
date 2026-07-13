import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
	BodySchema,
	ParamsSchema,
	QuerySchema,
} from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const SubEventTypeSchema = z.enum([
	"food",
	"parking",
	"session",
	"addon",
	"other",
]);

export const SubEventScanModeSchema = z.enum(["single_use", "multi_use"]);

export const RegistrationSubEventStatusSchema = z.enum([
	"selected",
	"confirmed",
	"cancelled",
	"used",
]);

export const SubEventPassStatusSchema = z.enum([
	"active",
	"used",
	"cancelled",
	"expired",
]);

const dateRangeValidation = <
	T extends {
		startsAt?: string | null;
		endsAt?: string | null;
	},
>(
	schema: z.ZodType<T>,
) =>
	schema.refine(
		(data) =>
			!data.startsAt ||
			!data.endsAt ||
			new Date(data.endsAt) > new Date(data.startsAt),
		{
			message: "endsAt must be after startsAt",
			path: ["endsAt"],
		},
	);

export const CreateSubEventInputObjectSchema = z.object({
	title: z.string().min(1).max(255),
	description: z.string().optional(),
	type: SubEventTypeSchema.default("addon"),
	scanMode: SubEventScanModeSchema.default("single_use"),
	price: z.number().int().min(0).default(0),
	capacity: z.number().int().positive().optional(),
	maxPerRegistration: z.number().int().positive().default(1),
	startsAt: z.string().datetime().optional(),
	endsAt: z.string().datetime().optional(),
	isRequired: z.boolean().default(false),
	isActive: z.boolean().default(true),
});

export const UpdateSubEventInputObjectSchema = z.object({
	title: z.string().min(1).max(255).optional(),
	description: z.string().optional(),
	type: SubEventTypeSchema.optional(),
	scanMode: SubEventScanModeSchema.optional(),
	price: z.number().int().min(0).optional(),
	capacity: z.number().int().positive().nullable().optional(),
	maxPerRegistration: z.number().int().positive().optional(),
	startsAt: z.string().datetime().nullable().optional(),
	endsAt: z.string().datetime().nullable().optional(),
	isRequired: z.boolean().optional(),
	isActive: z.boolean().optional(),
});

export const CreateSubEventInputSchema = dateRangeValidation(
	CreateSubEventInputObjectSchema,
);

export const UpdateSubEventInputSchema = dateRangeValidation(
	UpdateSubEventInputObjectSchema,
);

export const CreateSubEventSchema = BodySchema(CreateSubEventInputSchema);
export const UpdateSubEventSchema = BodySchema(UpdateSubEventInputSchema);

export const EventSubEventsParamsSchema = ParamsSchema(
	z.object({
		eventId: z.string().uuid(),
	}),
);

export const SubEventIdParamsSchema = ParamsSchema(
	z.object({
		subEventId: z.string().uuid(),
	}),
);

export const SubEventPassIdParamsSchema = ParamsSchema(
	z.object({
		passId: z.string().uuid(),
	}),
);

export const RegistrationIdParamsSchema = ParamsSchema(
	z.object({
		registrationId: z.string().uuid(),
	}),
);

export const SubEventListQuerySchema = QuerySchema(
	z.object({
		type: SubEventTypeSchema.optional(),
		isActive: z
			.enum(["true", "false"])
			.transform((value) => value === "true")
			.optional(),
		q: z.string().trim().optional(),
	}),
);

export const AssignRegistrationSubEventsSchema = BodySchema(
	z.object({
		items: z
			.array(
				z.object({
					subEventId: z.string().uuid(),
					quantity: z.number().int().positive().default(1),
					status: RegistrationSubEventStatusSchema.optional(),
				}),
			)
			.min(1),
	}),
);

export const ScanSubEventPassSchema = BodySchema(
	z.object({
		qrToken: z.string().min(1),
		expectedSubEventId: z.string().uuid().optional(),
	}),
);

export const SubEventSchema = z
	.object({
		id: z.string().uuid(),
		eventId: z.string().uuid(),
		title: z.string(),
		description: z.string().nullish(),
		type: SubEventTypeSchema,
		scanMode: SubEventScanModeSchema,
		price: z.number().int(),
		capacity: z.number().int().nullish(),
		maxPerRegistration: z.number().int(),
		startsAt: z.string().datetime().nullish(),
		endsAt: z.string().datetime().nullish(),
		isRequired: z.boolean(),
		isActive: z.boolean(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("SubEvent");

export const SubEventPassSchema = z
	.object({
		id: z.string().uuid(),
		registrationSubEventId: z.string().uuid(),
		registrationId: z.string().uuid(),
		eventId: z.string().uuid(),
		subEventId: z.string().uuid(),
		code: z.string(),
		qrToken: z.string(),
		status: SubEventPassStatusSchema,
		scanCount: z.number().int(),
		usedAt: z.string().datetime().nullish(),
		lastScannedAt: z.string().datetime().nullish(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("SubEventPass");

export const RegistrationSubEventSchema = z
	.object({
		id: z.string().uuid(),
		registrationId: z.string().uuid(),
		subEventId: z.string().uuid(),
		quantity: z.number().int(),
		status: RegistrationSubEventStatusSchema,
		assignedAt: z.string().datetime(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
		subEvent: SubEventSchema,
		pass: SubEventPassSchema.nullish(),
	})
	.openapi("RegistrationSubEvent");

export const ScanSubEventPassResponseSchema = z
	.object({
		status: z.enum(["success", "duplicate", "invalid", "used", "expired"]),
		pass: SubEventPassSchema,
		subEvent: SubEventSchema,
		registration: z.object({
			id: z.string().uuid(),
			userId: z.number(),
			status: z.string(),
			userName: z.string().nullish(),
			userEmail: z.string().email(),
		}),
	})
	.openapi("ScanSubEventPassResponse");

export type CreateSubEventType = z.infer<typeof CreateSubEventSchema>["body"];
export type UpdateSubEventType = z.infer<typeof UpdateSubEventSchema>["body"];
export type AssignRegistrationSubEventsType = z.infer<
	typeof AssignRegistrationSubEventsSchema
>["body"];
export type ScanSubEventPassType = z.infer<
	typeof ScanSubEventPassSchema
>["body"];
export type SubEventListQueryType = z.infer<
	typeof SubEventListQuerySchema
>["query"];
