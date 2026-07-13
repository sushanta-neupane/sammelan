import type { Request, Response } from "express";
import type { CheckInTicketType, UpdateTicketType } from "./ticket.schema";
import * as ticketServices from "./ticket.service";

/* ======================================================
   CHECK-IN
====================================================== */

export const CheckInTicketController = async (req: Request, res: Response) => {
	const user = req.decoded_user;
	if (!user) return res.status(401).send("Unauthorized");

	const { qrToken, eventId, confirmPayment } = req.body as CheckInTicketType;
	const serviceResponse = await ticketServices.checkInTicketService(
		qrToken,
		user,
		{ eventId, confirmPayment },
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   READ
====================================================== */

export const GetTicketByIdController = async (req: Request, res: Response) => {
	const id = req.params.id as string;
	const serviceResponse = await ticketServices.getTicketByIdService(id);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetTicketQrImageController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user;
	if (!user) return res.status(401).send("Unauthorized");

	const id = req.params.id as string;
	const result = await ticketServices.getTicketQrImageService(id, user.id);

	if (!result.ok) {
		return res.status(result.statusCode).send(result.message);
	}

	res.setHeader("Content-Type", "image/png");
	res.setHeader("Cache-Control", "private, max-age=300");
	return res.status(200).send(result.image);
};

/* ======================================================
   UPDATE
====================================================== */

export const UpdateTicketController = async (req: Request, res: Response) => {
	const id = req.params.id as string;
	const body = req.body as UpdateTicketType;
	const serviceResponse = await ticketServices.updateTicketService(id, body);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
