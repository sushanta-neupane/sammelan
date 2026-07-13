import type { Request, Response } from "express";
import { z } from "zod";
import { env } from "@/common/utils/envConfig";
import { logger } from "@/common/utils/logger";
import * as paymentModel from "./payment.model";
import type {
	EsewaCallbackParamsType,
	EsewaCallbackType,
	EventIdPaymentsType,
	PaymentIdType,
} from "./payment.schema";
import * as paymentServices from "./payment.service";
import { decodeEsewaSuccessPayload } from "./payment.utils";

const uuidSchema = z.string().uuid();

const resolveCallbackPaymentId = (query: EsewaCallbackType) => {
	const candidates = [query.localPaymentId, query.paymentId].flatMap((value) =>
		Array.isArray(value) ? value : value ? [value] : [],
	);

	return candidates.find((value) => uuidSchema.safeParse(value).success);
};

const resolvePathPaymentId = (req: Request) => {
	const params = req.params as Partial<EsewaCallbackParamsType>;
	return uuidSchema.safeParse(params.paymentId).success
		? params.paymentId
		: undefined;
};

const resolvePaymentIdFromSuccessPayload = async (encodedData?: string) => {
	if (!encodedData) {
		return undefined;
	}

	try {
		const payload = decodeEsewaSuccessPayload(encodedData);
		const transactionUuid = payload.transaction_uuid;

		if (!transactionUuid) {
			return undefined;
		}

		const payment =
			await paymentModel.findPaymentByTransactionUuid(transactionUuid);
		return payment?.id;
	} catch (error) {
		console.warn(
			"[eSewa success callback] failed to resolve payment from data",
			{
				error: error instanceof Error ? error.message : error,
			},
		);
		return undefined;
	}
};

export const GetEventPaymentsController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { eventId } = req.params as unknown as EventIdPaymentsType;

	const serviceResponse = await paymentServices.getEventPaymentsService(
		eventId,
		user.id,
	);

	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const SettleOfflinePaymentController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { paymentId } = req.params as unknown as PaymentIdType;

	const serviceResponse = await paymentServices.settleOfflinePaymentService(
		paymentId,
		user.id,
	);

	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const EsewaSuccessRedirectController = async (
	req: Request,
	res: Response,
) => {
	const query = req.query as unknown as EsewaCallbackType;
	const data = typeof req.query.data === "string" ? req.query.data : undefined;
	const paymentId =
		resolvePathPaymentId(req) ??
		resolveCallbackPaymentId(query) ??
		(await resolvePaymentIdFromSuccessPayload(data));

	console.log("[eSewa success callback] incoming query", {
		paymentId,
		query: req.query,
		hasData: Boolean(data),
	});

	logger.info(
		{
			paymentId,
			query: req.query,
			hasData: Boolean(data),
		},
		"Received eSewa success callback",
	);

	if (!paymentId) {
		return res.redirect(
			`${env.WEB_URL}/registerevent/payment/failure?reason=missing-payment`,
		);
	}

	const result = await paymentServices.completeEsewaPaymentService(
		paymentId,
		data,
	);

	return res.redirect(result.redirectTo);
};

export const EsewaFailureRedirectController = async (
	req: Request,
	res: Response,
) => {
	const query = req.query as unknown as EsewaCallbackType;
	const paymentId =
		resolvePathPaymentId(req) ?? resolveCallbackPaymentId(query);

	console.warn("[eSewa failure callback] incoming query", {
		paymentId,
		query: req.query,
	});

	logger.warn(
		{
			paymentId,
			query: req.query,
		},
		"Received eSewa failure callback",
	);

	if (!paymentId) {
		return res.redirect(
			`${env.WEB_URL}/registerevent/payment/failure?reason=missing-payment`,
		);
	}

	const result = await paymentServices.failEsewaPaymentService(paymentId);

	return res.redirect(result.redirectTo);
};
