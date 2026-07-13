import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { OAUTH_PROVIDERS } from "@/common/constants/user";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_SPECIAL_CHARACTER_REGEX = /[^A-Za-z0-9]/;
const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;

const PasswordSchema = z
	.string()
	.min(
		PASSWORD_MIN_LENGTH,
		`Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
	)
	.regex(
		PASSWORD_UPPERCASE_REGEX,
		"Password must include at least one uppercase letter",
	)
	.regex(
		PASSWORD_SPECIAL_CHARACTER_REGEX,
		"Password must include at least one special character",
	)
	.openapi("User password");

// Register schema
export const RegisterSchema = BodySchema(
	z.object({
		email: z.string().email().openapi("User email"),
		password: PasswordSchema,
	}),
);

export const ProviderSchema = ParamsSchema(
	z.object({
		provider: z.enum(OAUTH_PROVIDERS).openapi("OAuth provider"),
	}),
);

export const OAuthProvidersResponseSchema = z.object({
	providers: z.array(
		z.object({
			name: z.string(),
			displayName: z.string(),
		}),
	),
});

// OAuth callback body
export const OAuthCallbackSchema = BodySchema(
	z.object({
		code: z.string().openapi("OAuth authorization code"),
	}),
);

// Login schema
export const LoginSchema = BodySchema(
	z.object({
		email: z.string().email().openapi("User email"),
		password: z.string().openapi("User password"),
	}),
);

export const RefreshTokenSchema = BodySchema(
	z.object({
		refreshToken: z.string().min(1).openapi("JWT refresh token"),
	}),
);

export const UpdateProfileBodySchema = z.object({
	name: z.string().optional().openapi("User name"),
	avatar_url: z.string().url().optional().openapi("Avatar URL"),
});

// Update Profile schema
export const UpdateProfileSchema = BodySchema(UpdateProfileBodySchema);

// Change Password schema
export const ChangePasswordSchema = BodySchema(
	z.object({
		oldPassword: z.string().min(1).optional().openapi("Old password"),
		newPassword: PasswordSchema.openapi("New password"),
	}),
);

export const ForgotPasswordSchema = BodySchema(
	z.object({
		email: z.string().email().openapi("User email"),
	}),
);

export const ResetPasswordSchema = BodySchema(
	z.object({
		token: z.string().min(1).openapi("Password reset token"),
		newPassword: PasswordSchema.openapi("New password"),
	}),
);

// Verify Email OTP schema
export const VerifyEmailSchema = BodySchema(
	z.object({
		email: z.string().email().openapi("User email"),
		otp: z
			.string()
			.regex(/^\d{6}$/, "OTP must be a 6-digit code")
			.openapi("6-digit OTP code"),
	}),
);

export const ResendOtpSchema = BodySchema(
	z.object({
		email: z.string().email().openapi("User email"),
	}),
);

export const UserIdSchema = ParamsSchema(
	z.object({
		id: z.coerce.number().int().positive().openapi("User ID"),
	}),
);

export const SetUserActiveSchema = BodySchema(
	z.object({
		isActive: z.boolean().openapi("Set whether the user is active"),
	}),
);

export type RegisterType = z.infer<typeof RegisterSchema>["body"];
export type LoginType = z.infer<typeof LoginSchema>["body"];
export type RefreshTokenType = z.infer<typeof RefreshTokenSchema>["body"];
export type ProviderType = z.infer<typeof ProviderSchema>["params"];
export type OAuthCallbackType = z.infer<typeof OAuthCallbackSchema>["body"];
export type UpdateProfileType = z.infer<typeof UpdateProfileSchema>["body"];
export type ChangePasswordType = z.infer<typeof ChangePasswordSchema>["body"];
export type VerifyEmailType = z.infer<typeof VerifyEmailSchema>["body"];
export type ResendOtpType = z.infer<typeof ResendOtpSchema>["body"];
export type ForgotPasswordType = z.infer<typeof ForgotPasswordSchema>["body"];
export type ResetPasswordType = z.infer<typeof ResetPasswordSchema>["body"];
export type UserIdType = z.infer<typeof UserIdSchema>["params"];
export type SetUserActiveType = z.infer<typeof SetUserActiveSchema>["body"];
