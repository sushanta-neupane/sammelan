import { StatusCodes } from "http-status-codes";
import type { AuthTokenPayload } from "@/common/express";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { findCollaborator } from "../collaborator/collaborator.model";
import * as paymentModel from "../payment/payment.model";
import {
	createRegistrationScanLog,
	findTicketById,
	findTicketByQrToken,
	findTicketWithRegistrationById,
	updateTicket,
	updateTicketCheckIn,
} from "./ticket.model";
import type { UpdateTicketType } from "./ticket.schema";
import { generateQrImage } from "./ticket.utils";

/* ======================================================
   CHECK-IN AUTHORIZATION
====================================================== */

type CheckInEvent = {
	id: string;
	organizerId: number;
};

/**
 * A user may check in tickets for an event only if they are a platform admin,
 * the event organizer, or an active collaborator that holds the `canCheckIn`
 * permission. This prevents one organizer from scanning tickets that belong to
 * another organizer's event.
 */
const ensureCheckInAccess = async (
	event: CheckInEvent,
	user: AuthTokenPayload,
) => {
	if (user.role === "admin" || event.organizerId === user.id) {
		return { allowed: true as const };
	}

	const collaborator = await findCollaborator(event.id, user.id);
	if (collaborator?.isActive && collaborator.permissions.canCheckIn) {
		return { allowed: true as const };
	}

	return {
		allowed: false as const,
		statusCode: StatusCodes.FORBIDDEN,
		message: "You are not authorized to check in tickets for this event",
	};
};

/* ======================================================
   CHECK-IN TICKET
====================================================== */

export const checkInTicketService = async (
	qrToken: string,
	scannedByUser: AuthTokenPayload,
	options: { eventId?: string; confirmPayment?: boolean } = {},
) => {
	try {
		const ticketRow = await findTicketByQrToken(qrToken);

		if (!ticketRow) {
			return ServiceResponse().failure(
				"Invalid ticket token",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const { ticket, event, registration } = ticketRow;

		// 1. Authorize the scanner against this ticket's event.
		const access = await ensureCheckInAccess(event, scannedByUser);
		if (!access.allowed) {
			return ServiceResponse().failure(
				access.message,
				null,
				access.statusCode,
			);
		}

		// 1b. Online events don't support physical check-in. New online events
		//     don't generate tickets at all; this guard also protects any legacy
		//     ticket left over from before the online refactor.
		if (event.meta?.eventType === "online") {
			return ServiceResponse().failure(
				"Check-in is not available for online events.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		// 2. Reject tickets that belong to a different event than the one being
		//    scanned for (the scanner page is scoped to a single event).
		if (options.eventId && ticket.eventId !== options.eventId) {
			return ServiceResponse().failure(
				"This ticket is for a different event",
				null,
				StatusCodes.CONFLICT,
			);
		}

		const entryMode = event.meta?.entryMode ?? "single_use";

		if (ticket.status !== "active") {
			return ServiceResponse().failure(
				`Ticket is ${ticket.status}`,
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (ticket.checkInStatus === "checked_in") {
			if (entryMode === "single_use") {
				return ServiceResponse().failure(
					"Ticket already scanned",
					null,
					StatusCodes.CONFLICT,
				);
			}
		}

		// 3. Payment gate: pay-at-event tickets still owing money are blocked
		//    until staff confirm the cash payment.
		const latestPayment = await paymentModel.findLatestPaymentByRegistration(
			ticket.registrationId,
		);
		const paymentOwed =
			!!latestPayment &&
			latestPayment.method === "pay_at_event" &&
			latestPayment.status !== "completed" &&
			latestPayment.status !== "cancelled";

		if (paymentOwed && !options.confirmPayment) {
			return ServiceResponse().failure(
				`Registered — payment pending (Rs ${latestPayment.amount}). Collect payment to check in.`,
				{
					outcome: "payment_pending" as const,
					ticketId: ticket.id,
					attendeeName: ticket.attendeeName ?? registration.userName,
					attendeeEmail: ticket.attendeeEmail ?? registration.userEmail,
					registration,
					payment: {
						id: latestPayment.id,
						method: latestPayment.method,
						status: latestPayment.status,
						amount: latestPayment.amount,
					},
				},
				StatusCodes.PAYMENT_REQUIRED,
			);
		}

		// Staff collected cash → settle the pending pay-at-event payment.
		if (paymentOwed && options.confirmPayment) {
			await paymentModel.updatePayment(latestPayment.id, {
				status: "completed",
				paidAt: new Date(),
				transactionCode: "PAY_AT_EVENT",
				providerReference: "PAY_AT_EVENT",
			});
		}

		const updated = await updateTicketCheckIn(
			ticket.id,
			"checked_in",
			ticket.scanCount + 1,
		);

		await createRegistrationScanLog({
			ticketId: ticket.id,
			registrationId: ticket.registrationId,
			eventId: ticket.eventId,
			scannedByUserId: scannedByUser.id,
			status: "success",
			note:
				paymentOwed && options.confirmPayment
					? "Pay-at-event cash collected at check-in"
					: null,
			scannedAt: new Date(),
		});

		const settledPayment = paymentOwed
			? await paymentModel.findLatestPaymentByRegistration(
					ticket.registrationId,
				)
			: latestPayment;

		return ServiceResponse().success(
			paymentOwed && options.confirmPayment
				? "Payment collected and checked in successfully"
				: entryMode === "multi_use"
					? `Ticket scanned successfully. Count: ${updated[0].scanCount}`
					: "Ticket checked in successfully",
			{
				...updated[0],
				outcome: "checked_in" as const,
				attendeeName: updated[0].attendeeName ?? registration.userName,
				attendeeEmail: updated[0].attendeeEmail ?? registration.userEmail,
				registration,
				payment: settledPayment
					? {
							method: settledPayment.method,
							status: settledPayment.status,
							amount: settledPayment.amount,
						}
					: undefined,
			},
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET TICKET BY ID
====================================================== */

export const getTicketByIdService = async (id: string) => {
	try {
		const ticket = await findTicketById(id);

		if (!ticket) {
			return ServiceResponse().failure(
				"Ticket not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		return ServiceResponse().success(
			"Ticket fetched successfully",
			ticket,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getTicketQrImageService = async (id: string, userId: number) => {
	const ticketRow = await findTicketWithRegistrationById(id);

	if (!ticketRow) {
		return {
			ok: false as const,
			statusCode: StatusCodes.NOT_FOUND,
			message: "Ticket not found",
		};
	}

	if (ticketRow.registration.userId !== userId) {
		return {
			ok: false as const,
			statusCode: StatusCodes.FORBIDDEN,
			message: "Unauthorized",
		};
	}

	const image = await generateQrImage(ticketRow.ticket.qrToken);

	return {
		ok: true as const,
		image,
	};
};

/* ======================================================
   UPDATE TICKET
====================================================== */

export const updateTicketService = async (
	id: string,
	data: UpdateTicketType,
) => {
	try {
		const existing = await findTicketById(id);

		if (!existing) {
			return ServiceResponse().failure(
				"Ticket not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const updated = await updateTicket(id, data);

		return ServiceResponse().success(
			"Ticket updated successfully",
			updated[0],
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};
