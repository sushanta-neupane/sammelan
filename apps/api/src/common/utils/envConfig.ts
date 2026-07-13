import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({
	path:
		process.env.NODE_ENV === "development"
			? ".env.development.local"
			: ".env.local",
});

const cleanEnvString = (value: unknown) => {
	if (typeof value !== "string") return value;

	return value
		.trim()
		.replace(/\s+#.*$/u, "")
		.trim();
};

const urlEnv = (fallback?: string) =>
	z.preprocess(
		cleanEnvString,
		fallback ? z.string().url().default(fallback) : z.string().url(),
	);

const urlEnvWithCatch = (fallback: string) =>
	z.preprocess(cleanEnvString, z.string().url().catch(fallback));

const stringEnv = (fallback?: string) =>
	z.preprocess(
		cleanEnvString,
		fallback ? z.string().min(1).default(fallback) : z.string().min(1),
	);

const envSchema = z.object({
	NODE_ENV: z.enum(["development", "production", "test"]).default("production"),

	HOST: stringEnv("localhost"),

	PORT: z.coerce.number().int().positive().default(8080),

	CORS_ORIGIN: stringEnv("http://localhost:3000"),
	BASE_URL: urlEnvWithCatch("http://localhost:8000"),
	WEB_URL: urlEnvWithCatch("http://localhost:3000"),

	COMMON_RATE_LIMIT_MAX_REQUESTS: z.coerce
		.number()
		.int()
		.positive()
		.default(1000),

	COMMON_RATE_LIMIT_WINDOW_MS: z.coerce
		.number()
		.int()
		.positive()
		.default(15 * 60 * 1000),

	DATABASE_URL: urlEnv(),
	JWT_SECRET: stringEnv(),
	GOOGLE_CLIENT_ID: z.preprocess(cleanEnvString, z.string().optional()),
	GOOGLE_CLIENT_SECRET: z.preprocess(cleanEnvString, z.string().optional()),
	GOOGLE_CALLBACK_URL: z.preprocess(cleanEnvString, z.string().optional()),
	GOOGLE_REDIRECT_URI: z.preprocess(cleanEnvString, z.string().optional()),
	APPLE_CLIENT_ID: z.preprocess(cleanEnvString, z.string().optional()),
	APPLE_TEAM_ID: z.preprocess(cleanEnvString, z.string().optional()),
	APPLE_KEY_ID: z.preprocess(cleanEnvString, z.string().optional()),
	APPLE_PRIVATE_KEY: z.preprocess(cleanEnvString, z.string().optional()),
	APPLE_CALLBACK_URL: z.preprocess(cleanEnvString, z.string().optional()),
	EMAIL_HOST: stringEnv(),
	EMAIL_PORT: z.coerce.number().int().positive(),
	EMAIL_USER: stringEnv(),
	EMAIL_PASS: stringEnv(),
	EMAIL_FROM: z.string().email(),
	APPWRITE_ENDPOINT: urlEnv(),
	APPWRITE_KEY: stringEnv(),
	BUCKET_ID: stringEnv(),
	PROJECT_ID: stringEnv(),
	ESEWA_PRODUCT_CODE: stringEnv("EPAYTEST"),
	ESEWA_SECRET_KEY: stringEnv("8gBm/:&EnhH.1/q"),
	ESEWA_FORM_URL: urlEnv("https://rc-epay.esewa.com.np/api/epay/main/v2/form"),
	ESEWA_STATUS_URL: urlEnv(
		"https://rc.esewa.com.np/api/epay/transaction/status/",
	),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
	console.error("❌ Invalid environment variables:", parsedEnv.error.format());
	throw new Error("Invalid environment variables");
}

export const env = {
	...parsedEnv.data,
	isDevelopment: parsedEnv.data.NODE_ENV === "development",
	isProduction: parsedEnv.data.NODE_ENV === "production",
	isTest: parsedEnv.data.NODE_ENV === "test",
};
