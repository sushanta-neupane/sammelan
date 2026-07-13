import crypto from "node:crypto";
import { env } from "@/common/utils/envConfig";

const toBase64UrlDecodedJson = (value: string) => {
	const normalized = value.replace(/ /g, "+");
	return JSON.parse(Buffer.from(normalized, "base64").toString("utf8")) as {
		status?: string;
		signature?: string;
		transaction_code?: string;
		total_amount?: number | string;
		transaction_uuid?: string;
		product_code?: string;
		signed_field_names?: string;
	};
};

const createSignature = (message: string, secret = env.ESEWA_SECRET_KEY) =>
	crypto.createHmac("sha256", secret).update(message).digest("base64");

export const buildEsewaFormPayload = (params: {
	paymentId: string;
	transactionUuid: string;
	totalAmount: number;
}) => {
	const totalAmount = String(params.totalAmount);
	const signedFieldNames = "total_amount,transaction_uuid,product_code";
	const signatureMessage = `total_amount=${totalAmount},transaction_uuid=${params.transactionUuid},product_code=${env.ESEWA_PRODUCT_CODE}`;
	const signature = createSignature(signatureMessage, env.ESEWA_SECRET_KEY);

	const payload = {
		action: env.ESEWA_FORM_URL,
		fields: {
			amount: totalAmount,
			tax_amount: "0",
			total_amount: totalAmount,
			transaction_uuid: params.transactionUuid,
			product_code: env.ESEWA_PRODUCT_CODE,
			product_service_charge: "0",
			product_delivery_charge: "0",
			success_url: `${env.BASE_URL}/api/payments/esewa/${params.paymentId}/success`,
			failure_url: `${env.BASE_URL}/api/payments/esewa/${params.paymentId}/failure`,
			signed_field_names: signedFieldNames,
			signature,
		},
	};

	console.log("[eSewa payload] generated form payload", {
		paymentId: params.paymentId,
		transactionUuid: params.transactionUuid,
		signatureMessage,
		totalAmount,
		action: payload.action,
		fields: payload.fields,
	});

	return payload;
};

export const decodeEsewaSuccessPayload = (encodedData: string) =>
	toBase64UrlDecodedJson(encodedData);

export const verifyEsewaResponseSignature = (payload: {
	signature?: string;
	signed_field_names?: string;
	transaction_code?: string;
	status?: string;
	total_amount?: number | string;
	transaction_uuid?: string;
	product_code?: string;
}) => {
	const signedFieldNames = payload.signed_field_names?.split(",") ?? [];
	const message = signedFieldNames
		.map(
			(fieldName) =>
				`${fieldName}=${String(payload[fieldName as keyof typeof payload] ?? "")}`,
		)
		.join(",");

	return createSignature(message) === payload.signature;
};
