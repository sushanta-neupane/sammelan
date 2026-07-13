import { StatusCodes } from "http-status-codes";
import { z } from "zod";

export type ServiceResponse<T = null> = {
	success: boolean;
	message: string;
	data: T;
	statusCode: number;
};

export function ServiceResponse() {
	function success<T>(
		message: string,
		data: T,
		statusCode: number = StatusCodes.OK,
	): ServiceResponse<T> {
		return {
			success: true,
			message,
			data,
			statusCode,
		};
	}

	function failure<T>(
		message: string,
		data: T,
		statusCode: number = StatusCodes.BAD_REQUEST,
	): ServiceResponse<T> {
		return {
			success: false,
			message,
			data,
			statusCode,
		};
	}

	return { success, failure };
}
export const ServiceResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
	z.object({
		success: z.boolean(),
		message: z.string(),
		data: dataSchema.optional(),
		statusCode: z.number(),
	});
