import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError, type ZodSchema } from "zod";

import { ServiceResponse } from "../../common/models/serviceResponse";

export const validateRequest =
	(schema: ZodSchema) =>
	async (req: Request, res: Response, next: NextFunction) => {
		try {
			const parsed = await schema.parseAsync({
				body: req.body,
				query: req.query,
				params: req.params,
			});

			if (parsed.body && typeof parsed.body === "object") {
				Object.assign(req.body, parsed.body);
			}

			if (parsed.query && typeof parsed.query === "object") {
				Object.assign(req.query, parsed.query);
			}

			if (parsed.params && typeof parsed.params === "object") {
				Object.assign(req.params, parsed.params);
			}

			next();
		} catch (err) {
			const isValidationError = err instanceof ZodError;
			const errorMessage = isValidationError
				? (() => {
						const errors = err.issues.map((issue) => {
							const fieldPath =
								issue.path.length > 0 ? issue.path.join(".") : "root";
							return `${fieldPath}: ${issue.message}`;
						});

						return errors.length === 1
							? `Invalid input: ${errors[0]}`
							: `Invalid input (${errors.length} errors): ${errors.join("; ")}`;
					})()
				: err instanceof Error
					? err.message
					: "Invalid input";

			const statusCode = isValidationError
				? StatusCodes.BAD_REQUEST
				: StatusCodes.INTERNAL_SERVER_ERROR;
			const serviceResponse = ServiceResponse().failure(
				errorMessage,
				null,
				statusCode,
			);
			res.status(serviceResponse.statusCode).send(serviceResponse);
		}
	};
