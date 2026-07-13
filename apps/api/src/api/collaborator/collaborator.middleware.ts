import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { findEventById } from "../event/event.model";
import { findCollaborator } from "./collaborator.model";

export const authorizeCollaborator = (permission: string) => {
	return async (req: Request, res: Response, next: NextFunction) => {
		try {
			const user = req.decoded_user;
			if (!user) {
				const response = ServiceResponse().failure(
					"Unauthenticated",
					null,
					StatusCodes.UNAUTHORIZED,
				);
				return res.status(response.statusCode).send(response);
			}

			const eventId = req.params.id as string;
			if (!eventId) {
				return next();
			}

			const event = await findEventById(eventId);
			if (!event) {
				const response = ServiceResponse().failure(
					"Event not found",
					null,
					StatusCodes.NOT_FOUND,
				);
				return res.status(response.statusCode).send(response);
			}

			if (event.organizerId === user.id) {
				return next();
			}

			const collaborator = await findCollaborator(eventId, user.id);
			if (collaborator?.isActive) {
				const hasPermission = (
					collaborator.permissions as Record<string, boolean>
				)[permission];
				if (hasPermission) {
					return next();
				}
			}

			const response = ServiceResponse().failure(
				"Unauthorized: Missing required permission",
				null,
				StatusCodes.FORBIDDEN,
			);
			return res.status(response.statusCode).send(response);
		} catch (_error) {
			const response = ServiceResponse().failure(
				"Authorization error",
				null,
				StatusCodes.INTERNAL_SERVER_ERROR,
			);
			return res.status(response.statusCode).send(response);
		}
	};
};
