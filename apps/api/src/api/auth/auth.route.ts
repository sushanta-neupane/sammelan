import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router as ExpressRouter } from "express";
import { z } from "zod";

import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "../../common/utils/httpHandlers";
import {
	ChangePasswordController,
	ForgotPasswordController,
	ListUsersController,
	LoginController,
	OAuthCallbackController,
	OAuthRedirectController,
	ProfileController,
	RefreshTokenController,
	RegisterController,
	ResendOtpController,
	ResetPasswordController,
	SetUserActiveController,
	UpdateProfileController,
	VerifyEmailController,
} from "./auth.controller";
import { authenticate } from "./auth.middleware";
import {
	ChangePasswordSchema,
	ForgotPasswordSchema,
	LoginSchema,
	OAuthCallbackSchema,
	OAuthProvidersResponseSchema,
	ProviderSchema,
	RefreshTokenSchema,
	RegisterSchema,
	ResendOtpSchema,
	ResetPasswordSchema,
	SetUserActiveSchema,
	UpdateProfileSchema,
	UserIdSchema,
	VerifyEmailSchema,
} from "./auth.schema";
import { authUploadMiddleware, parseAuthMultipartBody } from "./auth.upload";
import { authorizeRoles } from "./authorize.middleware";

export const authRegistry = new OpenAPIRegistry();
export const authRouter: ExpressRouter = ExpressRouter();

// ─── Bearer Security Scheme ───────────────────────────────────────────────────
const bearerAuth = authRegistry.registerComponent(
	"securitySchemes",
	"bearerAuth",
	{
		type: "http",
		scheme: "bearer",
		bearerFormat: "JWT",
	},
);

// ─── Common response schemas ──────────────────────────────────────────────────
const TokenResponseSchema = z.object({
	token: z.string().openapi({ description: "JWT access token" }),
	accessToken: z.string().openapi({ description: "JWT access token" }),
	refreshToken: z.string().openapi({ description: "JWT refresh token" }),
	user: z
		.object({
			id: z.string().uuid(),
			email: z.string().email(),
			name: z.string().nullable(),
			avatar_url: z.string().url().nullable(),
			role: z.string(),
			provider: z.string(),
		})
		.openapi("User"),
});

const ProfileResponseSchema = z.object({
	user: z
		.object({
			id: z.string().uuid(),
			email: z.string().email(),
			name: z.string().nullable(),
			avatar_url: z.string().url().nullable(),
			role: z.string(),
			provider: z.string(),
		})
		.openapi("ProfileUser"),
});

const _OAuthRedirectResponseSchema = z.object({
	provider: z
		.string()
		.openapi({ description: "OAuth provider name (google | apple)" }),
	redirectUrl: z
		.string()
		.url()
		.openapi({ description: "URL to redirect the user to for OAuth login" }),
});

// ─── POST /auth/register ──────────────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/register",
	tags: ["Auth"],
	summary: "Register a new user",
	description:
		"Creates a new account using email and password and returns a JWT token.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: RegisterSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(
			TokenResponseSchema,
			"User registered successfully",
			201,
		),
		...createApiResponse(z.null(), "User already exists", 409),
	},
});

authRouter.post(
	"/register",
	validateRequest(RegisterSchema),
	RegisterController,
);

// ─── POST /auth/verify-email ─────────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/verify-email",
	tags: ["Auth"],
	summary: "Verify user email with OTP",
	description:
		"Verifies a user's email address using a 6-digit OTP sent during registration.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: VerifyEmailSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(z.null(), "Email verified successfully"),
		...createApiResponse(z.null(), "Invalid or expired OTP", 400),
		...createApiResponse(z.null(), "User not found", 404),
	},
});

authRouter.post(
	"/verify-email",
	validateRequest(VerifyEmailSchema),
	VerifyEmailController,
);

// ─── POST /auth/resend-otp ───────────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/resend-otp",
	tags: ["Auth"],
	summary: "Resend email verification OTP",
	description:
		"Resends a new OTP for users whose email has not been verified yet.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: ResendOtpSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(z.null(), "OTP sent successfully"),
		...createApiResponse(z.null(), "User not found", 404),
		...createApiResponse(z.null(), "Email already verified", 400),
	},
});

authRouter.post(
	"/resend-otp",
	validateRequest(ResendOtpSchema),
	ResendOtpController,
);

// ─── POST /auth/login ─────────────────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/login",
	tags: ["Auth"],
	summary: "Login with email & password",
	description:
		"Authenticates an existing user with email and password and returns a JWT token.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: LoginSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(TokenResponseSchema, "Login successful"),
		...createApiResponse(z.null(), "User not found", 404),
		...createApiResponse(z.null(), "Invalid password", 401),
	},
});

authRouter.post("/login", validateRequest(LoginSchema), LoginController);

authRegistry.registerPath({
	method: "post",
	path: "/api/auth/refresh",
	tags: ["Auth"],
	summary: "Refresh access token",
	description:
		"Exchanges a valid refresh token for a new access token and refresh token pair.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: RefreshTokenSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(TokenResponseSchema, "Token refreshed successfully"),
		...createApiResponse(z.null(), "Invalid or expired refresh token", 401),
	},
});

authRouter.post(
	"/refresh",
	validateRequest(RefreshTokenSchema),
	RefreshTokenController,
);

// ─── POST /auth/forgot-password ──────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/forgot-password",
	tags: ["Auth"],
	summary: "Send password reset email",
	description:
		"Sends a password reset link to the user email when an email/password account exists.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: ForgotPasswordSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(z.null(), "Password reset link email sent"),
		...createApiResponse(
			z.null(),
			"Social login users cannot reset password here",
			400,
		),
	},
});

authRouter.post(
	"/forgot-password",
	validateRequest(ForgotPasswordSchema),
	ForgotPasswordController,
);

// ─── POST /auth/reset-password ───────────────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/reset-password",
	tags: ["Auth"],
	summary: "Reset password with token",
	description:
		"Resets account password using a valid reset token generated from forgot password flow.",
	security: [],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: ResetPasswordSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(z.null(), "Password reset successfully"),
		...createApiResponse(z.null(), "Invalid or expired reset token", 400),
	},
});

authRouter.post(
	"/reset-password",
	validateRequest(ResetPasswordSchema),
	ResetPasswordController,
);

// ─── GET /auth/oauth/{provider} ───────────────────────────────────────────────
authRegistry.registerPath({
	method: "get",
	path: "/api/auth/oauth/providers",
	tags: ["Auth - OAuth"],
	summary: "List available OAuth providers",
	description:
		"Returns a list of all supported OAuth providers (e.g., google, apple).",
	security: [],
	responses: {
		...createApiResponse(
			OAuthProvidersResponseSchema,
			"List of OAuth providers returned",
		),
	},
});

authRouter.get("/oauth/providers", OAuthRedirectController);

// ─── POST /auth/oauth/{provider}/callback ─────────────────────────────────────
authRegistry.registerPath({
	method: "post",
	path: "/api/auth/oauth/{provider}/callback",
	tags: ["Auth - OAuth"],
	summary: "Handle OAuth callback",
	description:
		"Exchanges the authorization code received from the OAuth provider for a JWT token. Creates the user account if it does not already exist.",
	security: [],
	request: {
		params: ProviderSchema.shape.params,
		body: {
			required: true,
			content: {
				"application/json": {
					schema: OAuthCallbackSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(TokenResponseSchema, "OAuth login successful"),
		...createApiResponse(z.null(), "OAuth error / unsupported provider", 400),
	},
});

authRouter.post(
	"/oauth/:provider/callback",
	validateRequest(OAuthCallbackSchema),
	OAuthCallbackController,
);

// ─── GET /auth/profile ────────────────────────────────────────────────────────
authRegistry.registerPath({
	method: "get",
	path: "/api/auth/profile",
	tags: ["Auth"],
	summary: "Get current user profile",
	description:
		"Returns public profile information for the authenticated user. Requires a valid JWT bearer token.",
	security: [{ [bearerAuth.name]: [] }],
	responses: {
		...createApiResponse(ProfileResponseSchema, "Profile fetched successfully"),
		...createApiResponse(
			z.null(),
			"Unauthorized – missing or invalid token",
			401,
		),
		...createApiResponse(z.null(), "User not found", 404),
	},
});

authRouter.get("/profile", authenticate, ProfileController);

authRegistry.registerPath({
	method: "get",
	path: "/api/auth/users",
	tags: ["Auth"],
	summary: "Get all users",
	description: "Returns all users for the admin panel.",
	security: [{ bearerAuth: [] }],
	responses: {
		...createApiResponse(
			z.array(ProfileResponseSchema.shape.user),
			"List of users",
		),
	},
});
authRouter.get(
	"/users",
	authenticate,
	authorizeRoles("admin"),
	ListUsersController,
);

authRegistry.registerPath({
	method: "patch",
	path: "/api/auth/users/{id}/active",
	tags: ["Auth"],
	summary: "Set user active status (Admin)",
	description: "Allows an admin to activate/deactivate a user account.",
	security: [{ bearerAuth: [] }],
	request: {
		params: UserIdSchema.shape.params,
		body: {
			required: true,
			content: {
				"application/json": {
					schema: SetUserActiveSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(ProfileResponseSchema.shape.user, "User updated"),
		...createApiResponse(z.null(), "Unauthorized", 401),
		...createApiResponse(z.null(), "Forbidden", 403),
		...createApiResponse(z.null(), "User not found", 404),
	},
});
authRouter.patch(
	"/users/:id/active",
	authenticate,
	authorizeRoles("admin"),
	validateRequest(
		z.object({ ...UserIdSchema.shape, ...SetUserActiveSchema.shape }),
	),
	SetUserActiveController,
);

// ─── PATCH /auth/profile ──────────────────────────────────────────────────────
authRegistry.registerPath({
	method: "patch",
	path: "/api/auth/profile",
	tags: ["Auth"],
	summary: "Update current user profile",
	description:
		"Updates the name and / or avatar URL of the authenticated user.",
	security: [{ [bearerAuth.name]: [] }],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: UpdateProfileSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(ProfileResponseSchema, "Profile updated successfully"),
		...createApiResponse(
			z.null(),
			"Unauthorized – missing or invalid token",
			401,
		),
		...createApiResponse(z.null(), "User not found", 404),
	},
});

authRouter.patch(
	"/profile",
	authenticate,
	authUploadMiddleware,
	parseAuthMultipartBody,
	UpdateProfileController,
);

// ─── PATCH /auth/change-password ──────────────────────────────────────────────
authRegistry.registerPath({
	method: "patch",
	path: "/api/auth/change-password",
	tags: ["Auth"],
	summary: "Change password",
	description:
		"Allows an email/password user to update their password after verifying the current one. Social-login users cannot use this endpoint.",
	security: [{ [bearerAuth.name]: [] }],
	request: {
		body: {
			required: true,
			content: {
				"application/json": {
					schema: ChangePasswordSchema.shape.body,
				},
			},
		},
	},
	responses: {
		...createApiResponse(z.null(), "Password changed successfully"),
		...createApiResponse(z.null(), "Invalid old password", 401),
		...createApiResponse(
			z.null(),
			"Social login users cannot change password",
			400,
		),
		...createApiResponse(z.null(), "User not found", 404),
	},
});

authRouter.patch(
	"/change-password",
	authenticate,
	validateRequest(ChangePasswordSchema),
	ChangePasswordController,
);
