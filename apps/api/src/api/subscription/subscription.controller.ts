import type { Request, Response } from "express";
import { z } from "zod";
import { env } from "@/common/utils/envConfig";
import { logger } from "@/common/utils/logger";
import { decodeEsewaSuccessPayload } from "../payment/payment.utils";
import * as subscriptionModel from "./subscription.model";
import type {
	EsewaSubscriptionCallbackType,
	SubscriptionPaymentParamsType,
} from "./subscription.schema";
import * as subscriptionService from "./subscription.service";

const uuidSchema = z.string().uuid();

const resolveCallbackPaymentId = (query: EsewaSubscriptionCallbackType) => {
	const candidates = [query.localPaymentId, query.paymentId].flatMap((value) =>
		Array.isArray(value) ? value : value ? [value] : [],
	);
	return candidates.find((value) => uuidSchema.safeParse(value).success);
};

const resolvePathPaymentId = (req: Request) => {
	const params = req.params as Partial<SubscriptionPaymentParamsType>;
	return uuidSchema.safeParse(params.paymentId).success
		? params.paymentId
		: undefined;
};

const resolvePaymentIdFromSuccessPayload = async (encodedData?: string) => {
	if (!encodedData) return undefined;
	try {
		const payload = decodeEsewaSuccessPayload(encodedData);
		const transactionUuid = payload.transaction_uuid;
		if (!transactionUuid) return undefined;
		const payment =
			await subscriptionModel.findSubscriptionPaymentByTransactionUuid(
				transactionUuid,
			);
		return payment?.id;
	} catch (error) {
		logger.warn(
			{ error: error instanceof Error ? error.message : error },
			"Failed to resolve subscription payment from eSewa data",
		);
		return undefined;
	}
};

export const GetMyPlanController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const result = await subscriptionService.getMyPlanService(user.id);
	return res.status(result.statusCode).send(result);
};

export const UpgradeToPremiumController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const result = await subscriptionService.initiatePremiumUpgradeService(
		user.id,
	);
	return res.status(result.statusCode).send(result);
};

export const EsewaSubscriptionSuccessController = async (
	req: Request,
	res: Response,
) => {
	const query = req.query as unknown as EsewaSubscriptionCallbackType;
	const data = typeof req.query.data === "string" ? req.query.data : undefined;
	const paymentId =
		resolvePathPaymentId(req) ??
		resolveCallbackPaymentId(query) ??
		(await resolvePaymentIdFromSuccessPayload(data));

	if (!paymentId) {
		return res.redirect(
			`${env.WEB_URL}/profile/subscription/failure?reason=missing-payment`,
		);
	}

	const result = await subscriptionService.completeEsewaSubscriptionService(
		paymentId,
		data,
	);
	return res.redirect(result.redirectTo);
};

export const EsewaSubscriptionFailureController = async (
	req: Request,
	res: Response,
) => {
	const query = req.query as unknown as EsewaSubscriptionCallbackType;
	const paymentId =
		resolvePathPaymentId(req) ?? resolveCallbackPaymentId(query);

	if (!paymentId) {
		return res.redirect(
			`${env.WEB_URL}/profile/subscription/failure?reason=missing-payment`,
		);
	}

	const result = await subscriptionService.failEsewaSubscriptionService(
		paymentId,
	);
	return res.redirect(result.redirectTo);
};
