// middlewares/auth.middleware.ts
import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import type { AuthTokenPayload } from "@/common/express";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { verifyAccessToken } from "@/common/utils/jwt";
import { findUserByEmail } from "./auth.model";

export const authenticate = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	const authHeader = req.headers.authorization;

	if (!authHeader?.startsWith("Bearer ")) {
		const response = ServiceResponse().failure(
			"Authorization token missing",
			null,
			StatusCodes.UNAUTHORIZED,
		);
		return res.status(response.statusCode).send(response);
	}

	try {
		const token = authHeader.split(" ")[1];
		const decoded = verifyAccessToken(token) as AuthTokenPayload;

		const existingUser = await findUserByEmail(decoded.email);
		if (!existingUser) {
			const response = ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
			return res.status(response.statusCode).send(response);
		}

		if (!existingUser.isActive) {
			const response = ServiceResponse().failure(
				"User account is inactive",
				null,
				StatusCodes.FORBIDDEN,
			);
			return res.status(response.statusCode).send(response);
		}

		req.decoded_user = decoded;
		next();
	} catch {
		const response = ServiceResponse().failure(
			"Invalid or expired token",
			null,
			StatusCodes.UNAUTHORIZED,
		);
		return res.status(response.statusCode).send(response);
	}
};
export const optionalAuthenticate = async (
	req: Request,
	_res: Response,
	next: NextFunction,
) => {
	const authHeader = req.headers.authorization;

	if (!authHeader?.startsWith("Bearer ")) {
		return next();
	}

	try {
		const token = authHeader.split(" ")[1];
		const decoded = verifyAccessToken(token) as AuthTokenPayload;
		req.decoded_user = decoded;
		next();
	} catch {
		next();
	}
};
