import { eq } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import {
	calculateNetRevenue,
	calculatePlatformCommission,
	PLATFORM_COMMISSION_RATE,
} from "@/common/constants/revenue";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { env } from "@/common/utils/envConfig";
import { logger } from "@/common/utils/logger";
import { db, eventPayments } from "@/db";
import { findCollaborator } from "../collaborator/collaborator.model";
import * as registrationModel from "../event-registration/registration.model";
import { finalizeRegistrationAndNotify } from "../event-registration/registration.service";
import * as paymentModel from "./payment.model";
import {
	decodeEsewaSuccessPayload,
	verifyEsewaResponseSignature,
} from "./payment.utils";

const getDebugErrorDetails = (error: unknown) => {
	if (!(error instanceof Error)) {
		return { error };
	}

	const cause = error.cause;

	return {
		name: error.name,
		message: error.message,
		stack: error.stack,
		cause:
			cause && typeof cause === "object"
				? {
						name:
							"name" in cause && typeof cause.name === "string"
								? cause.name
								: undefined,
						message:
							"message" in cause && typeof cause.message === "string"
								? cause.message
								: undefined,
						code:
							"code" in cause && typeof cause.code === "string"
								? cause.code
								: undefined,
						errno:
							"errno" in cause &&
							(typeof cause.errno === "string" ||
								typeof cause.errno === "number")
								? cause.errno
								: undefined,
						syscall:
							"syscall" in cause && typeof cause.syscall === "string"
								? cause.syscall
								: undefined,
						hostname:
							"hostname" in cause && typeof cause.hostname === "string"
								? cause.hostname
								: undefined,
					}
				: cause,
	};
};

const ensurePaymentManagerAccess = async (eventId: string, userId: number) => {
	const event = await registrationModel.findEventById(eventId);

	if (!event) {
		return {
			ok: false as const,
			response: ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			),
		};
	}

	const isOwner = event.organizerId === userId;
	const collaborator = await findCollaborator(eventId, userId);
	const canManage =
		isOwner ||
		(collaborator?.isActive && collaborator.permissions.canManageRegistrations);

	if (!canManage) {
		return {
			ok: false as const,
			response: ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			),
		};
	}

	return {
		ok: true as const,
		event,
	};
};

const attachRevenueBreakdown = <T extends { amount: number }>(payment: T) => ({
	...payment,
	platformCommissionRate: PLATFORM_COMMISSION_RATE,
	platformCommission: calculatePlatformCommission(payment.amount),
	netAmount: calculateNetRevenue(payment.amount),
});

const verifyEsewaStatus = async (params: {
	transactionUuid: string;
	totalAmount: number;
}) => {
	const url = new URL(env.ESEWA_STATUS_URL);
	url.searchParams.set("product_code", env.ESEWA_PRODUCT_CODE);
	url.searchParams.set("total_amount", String(params.totalAmount));
	url.searchParams.set("transaction_uuid", params.transactionUuid);

	console.log("[eSewa status check] requesting verification", {
		url: url.toString(),
		transactionUuid: params.transactionUuid,
		totalAmount: params.totalAmount,
		productCode: env.ESEWA_PRODUCT_CODE,
	});

	let response: Response;

	try {
		response = await fetch(url, {
			method: "GET",
			headers: {
				Accept: "application/json",
			},
		});
	} catch (error) {
		console.error("[eSewa status check] fetch threw before HTTP response", {
			url: url.toString(),
			...getDebugErrorDetails(error),
		});

		throw error;
	}

	const rawBody = await response.text();

	console.log("[eSewa status check] raw response", {
		ok: response.ok,
		status: response.status,
		statusText: response.statusText,
		body: rawBody,
	});

	if (!response.ok) {
		throw new Error("Unable to verify eSewa transaction status");
	}

	return JSON.parse(rawBody) as {
		status?: string;
		refId?: string | null;
		ref_id?: string | null;
		totalAmount?: number | string;
		total_amount?: number | string;
		transaction_uuid?: string;
	};
};

const getEsewaReferenceId = (
	statusCheck: Awaited<ReturnType<typeof verifyEsewaStatus>>,
) => statusCheck.refId ?? statusCheck.ref_id ?? null;

export const getEventPaymentsService = async (
	eventId: string,
	userId: number,
) => {
	try {
		const access = await ensurePaymentManagerAccess(eventId, userId);
		if (!access.ok) return access.response;

		const payments = await paymentModel.findPaymentsByEvent(eventId);

		return ServiceResponse().success(
			"Payments fetched successfully",
			payments.map(attachRevenueBreakdown),
			StatusCodes.OK,
		);
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Internal Server Error";

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const settleOfflinePaymentService = async (
	paymentId: string,
	userId: number,
) => {
	try {
		const payment = await paymentModel.findPaymentById(paymentId);

		if (!payment) {
			return ServiceResponse().failure(
				"Payment not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const access = await ensurePaymentManagerAccess(payment.eventId, userId);
		if (!access.ok) return access.response;

		if (payment.method !== "pay_at_event") {
			return ServiceResponse().failure(
				"Only pay-at-event payments can be settled manually",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (!payment.registrationId) {
			return ServiceResponse().failure(
				"Registration not found for this payment",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (payment.status === "completed") {
			const existingPaymentWithDetails = (
				await paymentModel.findPaymentsByEvent(payment.eventId)
			).find((item) => item.id === payment.id);

			return ServiceResponse().success(
				"Payment already completed",
				existingPaymentWithDetails
					? attachRevenueBreakdown(existingPaymentWithDetails)
					: attachRevenueBreakdown(payment),
				StatusCodes.OK,
			);
		}

		const registration = await registrationModel.findRegistrationById(
			payment.registrationId,
		);

		if (!registration) {
			return ServiceResponse().failure(
				"Registration not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		await paymentModel.updatePayment(payment.id, {
			status: "completed",
			paidAt: new Date(),
			transactionCode: "PAY_AT_EVENT",
			providerReference: "PAY_AT_EVENT",
		});

		await finalizeRegistrationAndNotify({
			registrationId: payment.registrationId,
			eventId: payment.eventId,
			userId: registration.userId,
			event: access.event,
		});

		const updatedPaymentWithDetails = (
			await paymentModel.findPaymentsByEvent(payment.eventId)
		).find((item) => item.id === payment.id);
		const updatedPayment =
			updatedPaymentWithDetails ??
			(await paymentModel.findPaymentById(payment.id));

		return ServiceResponse().success(
			"Payment marked as paid",
			updatedPayment ? attachRevenueBreakdown(updatedPayment) : updatedPayment,
			StatusCodes.OK,
		);
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Internal Server Error";

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const completeEsewaPaymentService = async (
	paymentId: string,
	encodedData?: string,
) => {
	const payment = await paymentModel.findPaymentById(paymentId);

	console.log("[eSewa complete] starting payment completion", {
		paymentId,
		hasEncodedData: Boolean(encodedData),
		paymentFound: Boolean(payment),
		paymentStatus: payment?.status ?? null,
		registrationId: payment?.registrationId ?? null,
		transactionUuid: payment?.transactionUuid ?? null,
		amount: payment?.amount ?? null,
	});

	if (!payment?.registrationId) {
		console.warn(
			"[eSewa complete] stopping because payment or registration is missing",
			{
				paymentId,
				paymentFound: Boolean(payment),
				registrationId: payment?.registrationId ?? null,
				hasEncodedData: Boolean(encodedData),
			},
		);

		logger.warn(
			{ paymentId, hasEncodedData: Boolean(encodedData) },
			"eSewa success callback missing payment or registration",
		);
		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?reason=missing-payment`,
		};
	}

	if (payment.status === "completed") {
		console.log(
			"[eSewa complete] payment already completed, redirecting success",
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
			},
		);

		return {
			ok: true as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/success?eventId=${payment.eventId}`,
		};
	}

	if (!encodedData) {
		console.warn("[eSewa complete] stopping because encoded data is missing", {
			paymentId,
			eventId: payment.eventId,
			registrationId: payment.registrationId,
		});

		await paymentModel.updatePayment(payment.id, {
			status: "failed",
		});

		logger.warn(
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
				reason: "missing-success-payload",
			},
			"eSewa success callback missing payload, marking payment failed",
		);

		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	let payload: ReturnType<typeof decodeEsewaSuccessPayload>;

	try {
		payload = decodeEsewaSuccessPayload(encodedData);
		console.log("[eSewa complete] decoded success payload", payload);
	} catch (error) {
		console.error("[eSewa complete] failed to decode success payload", {
			paymentId,
			encodedData,
			error: error instanceof Error ? error.message : error,
		});

		await paymentModel.updatePayment(payment.id, {
			status: "failed",
		});

		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	const hasValidSignature = verifyEsewaResponseSignature(payload);
	const validationSnapshot = {
		hasValidSignature,
		payloadStatus: payload.status,
		expectedStatus: "COMPLETE",
		payloadProductCode: payload.product_code,
		expectedProductCode: env.ESEWA_PRODUCT_CODE,
		payloadTransactionUuid: payload.transaction_uuid,
		expectedTransactionUuid: payment.transactionUuid,
		payloadTotalAmount: Number(payload.total_amount),
		expectedAmount: payment.amount,
	};

	console.log("[eSewa complete] validation snapshot", validationSnapshot);

	if (
		!hasValidSignature ||
		payload.status !== "COMPLETE" ||
		payload.product_code !== env.ESEWA_PRODUCT_CODE ||
		payload.transaction_uuid !== payment.transactionUuid ||
		Number(payload.total_amount) !== payment.amount
	) {
		console.warn("[eSewa complete] validation failed, marking failed", {
			paymentId,
			...validationSnapshot,
		});

		await paymentModel.updatePayment(payment.id, {
			status: "failed",
		});

		logger.warn(
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
				hasValidSignature,
				payloadStatus: payload.status,
				payloadProductCode: payload.product_code,
				payloadTransactionUuid: payload.transaction_uuid,
				payloadTotalAmount: payload.total_amount,
				expectedTransactionUuid: payment.transactionUuid,
				expectedAmount: payment.amount,
			},
			"eSewa success callback validation failed, marking payment failed",
		);

		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	const statusCheck = await verifyEsewaStatus({
		transactionUuid: payment.transactionUuid,
		totalAmount: payment.amount,
	});

	console.log("[eSewa complete] status verification result", {
		paymentId,
		statusCheck,
	});

	if (statusCheck.status !== "COMPLETE") {
		console.warn("[eSewa complete] status check was not COMPLETE", {
			paymentId,
			statusCheck,
		});

		await paymentModel.updatePayment(payment.id, {
			status: "failed",
		});

		logger.warn(
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
				statusCheck,
			},
			"eSewa status verification did not return COMPLETE",
		);

		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	const registration = await registrationModel.findRegistrationById(
		payment.registrationId,
	);

	if (!registration) {
		console.warn(
			"[eSewa complete] stopping because registration was not found",
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
			},
		);

		logger.warn(
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
			},
			"eSewa payment completed but registration was not found",
		);
		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	const event = await registrationModel.findEventById(payment.eventId);

	if (!event) {
		console.warn("[eSewa complete] stopping because event was not found", {
			paymentId,
			eventId: payment.eventId,
			registrationId: payment.registrationId,
		});

		logger.warn(
			{
				paymentId,
				eventId: payment.eventId,
				registrationId: payment.registrationId,
			},
			"eSewa payment completed but event was not found",
		);
		return {
			ok: false as const,
			redirectTo: `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment.eventId}`,
		};
	}

	await db.transaction(async (tx) => {
		console.log("[eSewa complete] updating payment as completed", {
			paymentId: payment.id,
			transactionCode: payload.transaction_code ?? null,
			providerReference: statusCheck.refId ?? payload.transaction_code ?? null,
		});

		await tx
			.update(eventPayments)
			.set({
				status: "completed",
				transactionCode: payload.transaction_code ?? null,
				providerReference:
					getEsewaReferenceId(statusCheck) ?? payload.transaction_code ?? null,
				paidAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(eventPayments.id, payment.id));
	});

	await finalizeRegistrationAndNotify({
		registrationId: payment.registrationId,
		eventId: payment.eventId,
		userId: registration.userId,
		event,
	});

	console.log("[eSewa complete] registration finalized successfully", {
		paymentId,
		registrationId: payment.registrationId,
		eventId: payment.eventId,
	});

	logger.info(
		{
			paymentId,
			eventId: payment.eventId,
			registrationId: payment.registrationId,
			transactionUuid: payment.transactionUuid,
			redirectTo: `${env.WEB_URL}/registerevent/payment/success?eventId=${payment.eventId}`,
		},
		"eSewa payment completed successfully",
	);

	return {
		ok: true as const,
		redirectTo: `${env.WEB_URL}/registerevent/payment/success?eventId=${payment.eventId}`,
	};
};

export const failEsewaPaymentService = async (paymentId: string) => {
	console.warn("[eSewa failure] starting failure service", {
		paymentId,
	});

	const payment = await paymentModel.findPaymentById(paymentId);

	console.warn("[eSewa failure] payment lookup result", {
		paymentId,
		found: Boolean(payment),
		eventId: payment?.eventId ?? null,
		registrationId: payment?.registrationId ?? null,
		status: payment?.status ?? null,
		method: payment?.method ?? null,
		amount: payment?.amount ?? null,
		transactionUuid: payment?.transactionUuid ?? null,
	});

	let statusCheck: Awaited<ReturnType<typeof verifyEsewaStatus>> | null = null;

	if (payment) {
		try {
			console.warn(
				"[eSewa failure] checking eSewa status before local update",
				{
					paymentId: payment.id,
					transactionUuid: payment.transactionUuid,
					amount: payment.amount,
				},
			);

			statusCheck = await verifyEsewaStatus({
				transactionUuid: payment.transactionUuid,
				totalAmount: payment.amount,
			});

			console.warn("[eSewa failure] eSewa status check result", {
				paymentId: payment.id,
				statusCheck,
			});
		} catch (error) {
			console.error("[eSewa failure] eSewa status check failed", {
				paymentId: payment.id,
				transactionUuid: payment.transactionUuid,
				amount: payment.amount,
				...getDebugErrorDetails(error),
			});
		}
	}

	if (payment && statusCheck?.status === "PENDING") {
		console.warn(
			"[eSewa failure] keeping payment pending because eSewa reports PENDING",
			{
				paymentId: payment.id,
				previousStatus: payment.status,
			},
		);

		await paymentModel.updatePayment(payment.id, {
			status: "pending",
		});
	} else if (payment && statusCheck?.status === "COMPLETE") {
		console.warn(
			"[eSewa failure] eSewa reports COMPLETE even though failure_url was hit",
			{
				paymentId: payment.id,
				previousStatus: payment.status,
			},
		);

		await paymentModel.updatePayment(payment.id, {
			status: "completed",
			paidAt: new Date(),
			providerReference: getEsewaReferenceId(statusCheck),
		});
	} else if (payment && payment.status === "initiated") {
		console.warn("[eSewa failure] marking initiated payment as failed", {
			paymentId: payment.id,
			previousStatus: payment.status,
		});

		await paymentModel.updatePayment(payment.id, {
			status: "failed",
		});
	} else {
		console.warn("[eSewa failure] no status update needed", {
			paymentId,
			paymentFound: Boolean(payment),
			currentStatus: payment?.status ?? null,
		});
	}

	const redirectTo = `${env.WEB_URL}/registerevent/payment/failure?eventId=${payment?.eventId ?? ""}`;

	console.warn("[eSewa failure] redirecting user", {
		paymentId,
		redirectTo,
	});

	logger.warn(
		{
			paymentId,
			paymentFound: Boolean(payment),
			eventId: payment?.eventId ?? null,
			registrationId: payment?.registrationId ?? null,
			previousStatus: payment?.status ?? null,
			redirectTo,
		},
		"eSewa failure callback received",
	);

	return {
		redirectTo,
	};
};
