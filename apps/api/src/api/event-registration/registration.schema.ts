import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const AnswerSchema = z.object({
	questionId: z
		.string()
		.uuid()
		.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	answerText: z.string().optional().nullable(),
	answerJson: z
		.union([z.array(z.string()), z.number(), z.boolean(), z.null()])
		.optional(),
});

export const CreateRegistrationSchema = BodySchema(
	z.object({
		answers: z
			.array(AnswerSchema)
			.optional()
			.openapi({
				example: [
					{
						questionId: "550e8400-e29b-41d4-a716-446655440000",
						answerText: "John Doe",
					},
					{
						questionId: "550e8400-e29b-41d4-a716-446655440001",
						answerJson: ["Veg"],
					},
				],
			}),
		selectedSubEventIds: z.array(z.string().uuid()).optional(),
		paymentOption: z.enum(["esewa", "pay_at_event"]).optional(),
	}),
);

export const EventIdSchema = ParamsSchema(
	z.object({
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

export const RegistrationIdSchema = ParamsSchema(
	z.object({
		registrationId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440002" }),
	}),
);

export const RegistrationSchema = z
	.object({
		id: z.string().uuid(),
		eventId: z.string().uuid(),
		userId: z.number(),
		status: z.string(),
		registeredAt: z.string().datetime(),
		qrCode: z.string().nullable(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("EventRegistration");

export type CreateRegistrationType = z.infer<
	typeof CreateRegistrationSchema
>["body"];
export type EventIdType = z.infer<typeof EventIdSchema>["params"];
export type RegistrationIdType = z.infer<typeof RegistrationIdSchema>["params"];
export type RegistrationType = z.infer<typeof RegistrationSchema>;
