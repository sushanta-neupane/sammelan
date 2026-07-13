import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const QuestionSchema = z
	.object({
		id: z.string().uuid(),
		eventId: z.string().uuid(),
		question: z.string(),
		description: z.string().optional(),
		type: z.string(),
		isRequired: z.boolean(),
		sortOrder: z.number().int(),
		options: z.array(z.string()).optional(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("EventRegistrationQuestion");
export const CreateQuestionSchema = BodySchema(
	z.object({
		question: z
			.string()
			.min(1)
			.openapi({ example: "What is your meal preference?" }),
		description: z.string().optional(),
		type: z
			.enum([
				"text",
				"textarea",
				"number",
				"email",
				"phone",
				"select",
				"radio",
				"checkbox",
				"date",
			])
			.openapi({ example: "text" }),
		isRequired: z.boolean().optional().default(false),
		sortOrder: z.number().int().optional().default(0),
		options: z.array(z.string()).optional(),
	}),
);

export const UpdateNestedQuestionSchema = z.object({
	id: z
		.string()
		.uuid()
		.optional()
		.openapi({ example: "550e8400-e29b-41d4-a716-446655440003" }),
	...CreateQuestionSchema.shape.body.shape,
});

export const EventIdSchema = ParamsSchema(
	z.object({
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

export const QuestionIdSchema = ParamsSchema(
	z.object({
		questionId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440003" }),
	}),
);

export type CreateQuestionType = z.infer<typeof CreateQuestionSchema>["body"];
export type EventIdType = z.infer<typeof EventIdSchema>["params"];
export type QuestionIdType = z.infer<typeof QuestionIdSchema>["params"];
export type QuestionType = z.infer<typeof QuestionSchema>;
export type UpdateNestedQuestionType = z.infer<
	typeof UpdateNestedQuestionSchema
>;
