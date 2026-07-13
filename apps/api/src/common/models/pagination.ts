import { z } from "zod";
import { QuerySchema } from "./commonSchema";

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 8;
export const MAX_LIMIT = 24;

export const PaginationQueryObjectSchema = z.object({
	page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
	limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
	q: z.string().trim().optional(),
});

export const PaginationQuerySchema = QuerySchema(PaginationQueryObjectSchema);

export type PaginationQuery = z.infer<typeof PaginationQueryObjectSchema>;

export type PaginatedResult<T> = {
	items: T[];
	page: number;
	limit: number;
	total: number;
	totalPages: number;
	hasMore: boolean;
};

export const PaginatedResultSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
	z.object({
		items: z.array(itemSchema),
		page: z.number().int().min(1),
		limit: z.number().int().min(1),
		total: z.number().int().min(0),
		totalPages: z.number().int().min(0),
		hasMore: z.boolean(),
	});

export const createPaginatedResult = <T>(
	items: T[],
	page: number,
	limit: number,
	total: number,
): PaginatedResult<T> => {
	const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

	return {
		items,
		page,
		limit,
		total,
		totalPages,
		hasMore: page < totalPages,
	};
};
