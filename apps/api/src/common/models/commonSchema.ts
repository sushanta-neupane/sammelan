import z from "zod";

export const BodySchema = <T extends z.ZodTypeAny>(schema: T) =>
	z.object({
		body: schema,
	});

export const QuerySchema = <T extends z.ZodTypeAny>(schema: T) =>
	z.object({
		query: schema,
	});

export const ParamsSchema = <T extends z.ZodTypeAny>(schema: T) =>
	z.object({
		params: schema,
	});
