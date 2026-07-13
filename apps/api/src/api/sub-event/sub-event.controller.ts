import type { Request, Response } from "express";
import type {
	AssignRegistrationSubEventsType,
	CreateSubEventType,
	ScanSubEventPassType,
	SubEventListQueryType,
	UpdateSubEventType,
} from "./sub-event.schema";
import * as subEventServices from "./sub-event.service";

export const CreateSubEventController = async (req: Request, res: Response) => {
	const { eventId } = req.params;
	const body = req.body as CreateSubEventType;
	const serviceResponse = await subEventServices.createSubEventService(
		eventId as string,
		body,
		req.decoded_user!,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetEventSubEventsController = async (
	req: Request,
	res: Response,
) => {
	const { eventId } = req.params;
	const query = req.query as SubEventListQueryType;
	const serviceResponse = await subEventServices.getEventSubEventsService(
		eventId as string,
		req.decoded_user!,
		query,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const UpdateSubEventController = async (req: Request, res: Response) => {
	const { subEventId } = req.params;
	const body = req.body as UpdateSubEventType;
	const serviceResponse = await subEventServices.updateSubEventService(
		subEventId as string,
		body,
		req.decoded_user!,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const DeleteSubEventController = async (req: Request, res: Response) => {
	const { subEventId } = req.params;
	const serviceResponse =
		await subEventServices.deleteOrDeactivateSubEventService(
			subEventId as string,
			req.decoded_user!,
		);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const AssignRegistrationSubEventsController = async (
	req: Request,
	res: Response,
) => {
	const { registrationId } = req.params;
	const body = req.body as AssignRegistrationSubEventsType;
	const serviceResponse =
		await subEventServices.assignSubEventsToRegistrationService(
			registrationId as string,
			body,
			req.decoded_user!,
		);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetRegistrationSubEventsController = async (
	req: Request,
	res: Response,
) => {
	const { registrationId } = req.params;
	const serviceResponse =
		await subEventServices.getRegistrationSubEventsService(
			registrationId as string,
			req.decoded_user!,
		);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ScanSubEventPassController = async (
	req: Request,
	res: Response,
) => {
	const body = req.body as ScanSubEventPassType;
	const serviceResponse = await subEventServices.scanSubEventPassService(
		body.qrToken,
		body.expectedSubEventId,
		req.decoded_user!,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetSubEventPassQrImageController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(401).send("Unauthorized");

	const { passId } = req.params;
	const result = await subEventServices.getSubEventPassQrImageService(
		passId as string,
		user.id,
	);

	if (!result.ok) {
		return res.status(result.statusCode).send(result.message);
	}

	res.setHeader("Content-Type", "image/png");
	res.setHeader("Cache-Control", "private, max-age=300");
	return res.status(200).send(result.image);
};
