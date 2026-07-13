// utils/jwt.ts
import jwt from "jsonwebtoken";
import type { UserRole } from "@/common/constants/user";
import { env } from "./envConfig";

const JWT_SECRET = env.JWT_SECRET;
const ACCESS_TOKEN_EXPIRES_IN = "1d";
const REFRESH_TOKEN_EXPIRES_IN = "30d";
const RESET_PASSWORD_EXPIRES_IN = "15m";

type TokenUser = {
	id: number;
	email: string;
	role: UserRole;
};

type RefreshTokenPayload = TokenUser & {
	type: "refresh";
};

export const generateAccessToken = (user: TokenUser) => {
	return jwt.sign(
		{ id: user.id, email: user.email, role: user.role },
		JWT_SECRET,
		{ expiresIn: ACCESS_TOKEN_EXPIRES_IN },
	);
};

export const generateToken = generateAccessToken;

export const generateRefreshToken = (user: TokenUser) => {
	return jwt.sign(
		{ id: user.id, email: user.email, role: user.role, type: "refresh" },
		JWT_SECRET,
		{ expiresIn: REFRESH_TOKEN_EXPIRES_IN },
	);
};

export const verifyAccessToken = (token: string) => {
	const decoded = jwt.verify(token, JWT_SECRET);

	if (typeof decoded === "string" || decoded.type === "refresh") {
		throw new Error("Invalid access token");
	}

	return decoded;
};

export const verifyToken = verifyAccessToken;

export const verifyRefreshToken = (token: string) => {
	const decoded = jwt.verify(token, JWT_SECRET);

	if (
		typeof decoded === "string" ||
		(decoded as Partial<RefreshTokenPayload>).type !== "refresh"
	) {
		throw new Error("Invalid refresh token");
	}

	return decoded as RefreshTokenPayload;
};

export const generateVerificationToken = (email: string) => {
	return jwt.sign({ email }, JWT_SECRET, { expiresIn: "1h" });
};

export const generateResetPasswordToken = (email: string) => {
	return jwt.sign({ email, type: "password-reset" }, JWT_SECRET, {
		expiresIn: RESET_PASSWORD_EXPIRES_IN,
	});
};

export const verifyResetPasswordToken = (token: string) => {
	const decoded = jwt.verify(token, JWT_SECRET) as {
		email?: string;
		type?: string;
	};

	if (decoded.type !== "password-reset" || !decoded.email) {
		throw new Error("Invalid reset token");
	}

	return decoded;
};
