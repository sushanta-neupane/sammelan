import crypto from "node:crypto";
import { StatusCodes } from "http-status-codes";
import {
	PLAN_LIMITS,
	PREMIUM_DURATION_DAYS,
	PREMIUM_PRICE_NPR,
	resolveActivePlan,
} from "@/common/constants/plans";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { env } from "@/common/utils/envConfig";
import { logger } from "@/common/utils/logger";
import {
	buildEsewaFormPayload,
	decodeEsewaSuccessPayload,
	verifyEsewaResponseSignature,
} from "../payment/payment.utils";
import * as subscriptionModel from "./subscription.model";

const verifyEsewaStatus = async (params: {
	transactionUuid: string;
	totalAmount: number;
}) => {
	const url = new URL(env.ESEWA_STATUS_URL);
	url.searchParams.set("product_code", env.ESEWA_PRODUCT_CODE);
	url.searchParams.set("total_amount", String(params.totalAmount));
	url.searchParams.set("transaction_uuid", params.transactionUuid);

	const response = await fetch(url, {
		method: "GET",
		headers: { Accept: "application/json" },
	});

	const rawBody = await response.text();
	if (!response.ok) {
		throw new Error("Unable to verify eSewa subscription transaction status");
	}

	return JSON.parse(rawBody) as {
		status?: string;
		refId?: string | null;
		ref_id?: string | null;
	};
};

const getEsewaReferenceId = (
	statusCheck: Awaited<ReturnType<typeof verifyEsewaStatus>>,
) => statusCheck.refId ?? statusCheck.ref_id ?? null;

export const getMyPlanService = async (userId: number) => {
	try {
		const userRow = await subscriptionModel.findUserPlan(userId);
		if (!userRow) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const effectivePlan = resolveActivePlan(
			userRow.plan,
			userRow.planExpiresAt,
		);
		const activeEvents = await subscriptionModel.countActiveEventsByOrganizer(
			userId,
		);

		return ServiceResponse().success(
			"Plan fetched",
			{
				plan: userRow.plan,
				effectivePlan,
				planExpiresAt: userRow.planExpiresAt
					? userRow.planExpiresAt.toISOString()
					: null,
				usage: { activeEvents },
				limits: PLAN_LIMITS[effectivePlan],
				pricing: {
					premiumPriceNpr: PREMIUM_PRICE_NPR,
					durationDays: PREMIUM_DURATION_DAYS,
				},
			},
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

export const initiatePremiumUpgradeService = async (userId: number) => {
	try {
		const userRow = await subscriptionModel.findUserPlan(userId);
		if (!userRow) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const effectivePlan = resolveActivePlan(
			userRow.plan,
			userRow.planExpiresAt,
		);

		if (effectivePlan === "premium") {
			return ServiceResponse().failure(
				"You already have an active Premium plan.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const transactionUuid = `sub-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

		const payment = await subscriptionModel.insertSubscriptionPayment({
			userId,
			plan: "premium",
			status: "initiated",
			amount: PREMIUM_PRICE_NPR,
			currency: "NPR",
			durationDays: PREMIUM_DURATION_DAYS,
			transactionUuid,
		});

		if (!payment) {
			return ServiceResponse().failure(
				"Failed to start subscription payment",
				null,
				StatusCodes.INTERNAL_SERVER_ERROR,
			);
		}

		const paymentForm = buildEsewaFormPayload({
			paymentId: payment.id,
			transactionUuid: payment.transactionUuid,
			totalAmount: payment.amount,
		});

		// The payment.utils success_url uses the registration payment path; override
		// it to point at our subscription-specific callback so the right handler runs.
		paymentForm.fields.success_url = `${env.BASE_URL}/api/subscriptions/esewa/${payment.id}/success`;
		paymentForm.fields.failure_url = `${env.BASE_URL}/api/subscriptions/esewa/${payment.id}/failure`;

		return ServiceResponse().success(
			"Subscription payment initiated",
			{
				paymentId: payment.id,
				paymentForm,
			},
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

const buildSubscriptionRedirect = (
	kind: "success" | "failure",
	queryParams: Record<string, string | undefined> = {},
) => {
	const url = new URL(`${env.WEB_URL}/profile/subscription/${kind}`);
	for (const [key, value] of Object.entries(queryParams)) {
		if (value !== undefined && value !== "") {
			url.searchParams.set(key, value);
		}
	}
	return url.toString();
};

export const completeEsewaSubscriptionService = async (
	paymentId: string,
	encodedData?: string,
) => {
	const payment =
		await subscriptionModel.findSubscriptionPaymentById(paymentId);

	if (!payment) {
		return {
			ok: false as const,
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "missing-payment",
			}),
		};
	}

	if (payment.status === "completed") {
		return {
			ok: true as const,
			redirectTo: buildSubscriptionRedirect("success", {
				paymentId: payment.id,
			}),
		};
	}

	if (!encodedData) {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "failed",
		});
		return {
			ok: false as const,
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "missing-payload",
			}),
		};
	}

	let payload: ReturnType<typeof decodeEsewaSuccessPayload>;
	try {
		payload = decodeEsewaSuccessPayload(encodedData);
	} catch {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "failed",
		});
		return {
			ok: false as const,
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "invalid-payload",
			}),
		};
	}

	const hasValidSignature = verifyEsewaResponseSignature(payload);
	if (
		!hasValidSignature ||
		payload.status !== "COMPLETE" ||
		payload.product_code !== env.ESEWA_PRODUCT_CODE ||
		payload.transaction_uuid !== payment.transactionUuid ||
		Number(payload.total_amount) !== payment.amount
	) {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "failed",
		});
		logger.warn(
			{
				paymentId,
				hasValidSignature,
				payloadStatus: payload.status,
				payloadProductCode: payload.product_code,
				payloadTransactionUuid: payload.transaction_uuid,
				expectedTransactionUuid: payment.transactionUuid,
				payloadTotalAmount: payload.total_amount,
				expectedAmount: payment.amount,
			},
			"eSewa subscription callback signature/payload validation failed",
		);
		return {
			ok: false as const,
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "validation-failed",
			}),
		};
	}

	const statusCheck = await verifyEsewaStatus({
		transactionUuid: payment.transactionUuid,
		totalAmount: payment.amount,
	});

	if (statusCheck.status !== "COMPLETE") {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "failed",
		});
		return {
			ok: false as const,
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "status-not-complete",
			}),
		};
	}

	const userRow = await subscriptionModel.findUserPlan(payment.userId);
	const now = new Date();
	const baseExpiry =
		userRow?.plan === "premium" &&
		userRow.planExpiresAt &&
		userRow.planExpiresAt > now
			? userRow.planExpiresAt
			: now;
	const activatedUntil = new Date(
		baseExpiry.getTime() + payment.durationDays * 24 * 60 * 60 * 1000,
	);

	await subscriptionModel.updateSubscriptionPayment(payment.id, {
		status: "completed",
		transactionCode: payload.transaction_code ?? null,
		providerReference:
			getEsewaReferenceId(statusCheck) ?? payload.transaction_code ?? null,
		paidAt: now,
		activatedUntil,
	});

	await subscriptionModel.updateUserPlan(payment.userId, {
		plan: "premium",
		planExpiresAt: activatedUntil,
	});

	logger.info(
		{
			paymentId,
			userId: payment.userId,
			activatedUntil: activatedUntil.toISOString(),
		},
		"User upgraded to Premium",
	);

	return {
		ok: true as const,
		redirectTo: buildSubscriptionRedirect("success", { paymentId: payment.id }),
	};
};

export const failEsewaSubscriptionService = async (paymentId: string) => {
	const payment =
		await subscriptionModel.findSubscriptionPaymentById(paymentId);

	if (!payment) {
		return {
			redirectTo: buildSubscriptionRedirect("failure", {
				reason: "missing-payment",
			}),
		};
	}

	let statusCheck: Awaited<ReturnType<typeof verifyEsewaStatus>> | null = null;
	try {
		statusCheck = await verifyEsewaStatus({
			transactionUuid: payment.transactionUuid,
			totalAmount: payment.amount,
		});
	} catch (error) {
		logger.warn(
			{
				paymentId,
				error: error instanceof Error ? error.message : error,
			},
			"Subscription status check failed during failure callback",
		);
	}

	if (statusCheck?.status === "COMPLETE") {
		return completeEsewaSubscriptionService(paymentId, undefined).then(
			(result) => ({ redirectTo: result.redirectTo }),
		);
	}

	if (statusCheck?.status === "PENDING") {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "pending",
		});
	} else if (payment.status === "initiated") {
		await subscriptionModel.updateSubscriptionPayment(payment.id, {
			status: "failed",
		});
	}

	return {
		redirectTo: buildSubscriptionRedirect("failure", {
			paymentId: payment.id,
		}),
	};
};
