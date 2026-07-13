import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import type {
	CreateRegistrationType,
	EventIdType,
	RegistrationIdType,
} from "./registration.schema";
import * as registrationServices from "./registration.service";

/* ======================================================
   REGISTER FOR EVENT
====================================================== */

export const RegisterForEventController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { eventId } = req.params as unknown as EventIdType;
	const body = req.body as CreateRegistrationType;

	const serviceResponse = await registrationServices.registerForEventService(
		user.id,
		eventId,
		body.answers,
		body.selectedSubEventIds,
		body.paymentOption,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   READ
====================================================== */

export const GetMyRegistrationsController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const serviceResponse = await registrationServices.getMyRegistrationsService(
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetRegistrationsByEventController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { eventId } = req.params as unknown as EventIdType;

	const serviceResponse =
		await registrationServices.getRegistrationsByEventService(eventId, user.id);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   UPDATE
====================================================== */

export const CancelRegistrationController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { registrationId } = req.params as unknown as RegistrationIdType;
	const isAdmin = user.role === "admin";

	const serviceResponse = await registrationServices.cancelRegistrationService(
		registrationId,
		user.id,
		isAdmin,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
