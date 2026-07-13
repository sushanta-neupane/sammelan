import type { Request, Response } from "express";
import { fileStorageService } from "@/common/storage/file-storage.service";
import { env } from "@/common/utils/envConfig";
import {
	type ProviderType,
	type RefreshTokenType,
	UpdateProfileBodySchema,
} from "./auth.schema";
import * as authServices from "./auth.service";
import { handleAuthUploadError } from "./auth.upload";

// Email/password registration
export const RegisterController = async (req: Request, res: Response) => {
	const { body } = req;
	const serviceResponse = await authServices.registerUserService(body);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

// Email/password login
export const LoginController = async (req: Request, res: Response) => {
	const { body } = req;
	const serviceResponse = await authServices.loginUserService(
		body.email,
		body.password,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const RefreshTokenController = async (req: Request, res: Response) => {
	const { refreshToken } = req.body as RefreshTokenType;
	const serviceResponse = await authServices.refreshTokenService(refreshToken);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

// redirerect urls
export const OAuthRedirectController = (_req: Request, res: Response) => {
	const google =
		`https://accounts.google.com/o/oauth2/v2/auth?` +
		`client_id=${env.GOOGLE_CLIENT_ID}` +
		`&redirect_uri=${env.GOOGLE_CALLBACK_URL}` +
		`&response_type=code` +
		`&scope=profile email` +
		`&prompt=select_account`;

	const apple =
		`https://appleid.apple.com/auth/authorize?` +
		`client_id=${env.APPLE_CLIENT_ID}` +
		`&redirect_uri=${env.APPLE_CALLBACK_URL}` +
		`&response_type=code` +
		`&scope=name email`;
	const allProviders = {
		google,
		apple,
	};
	const responseBody = {
		status: "true",
		message: "OAuth redirect URL returned",
		statusCode: 200,
		data: allProviders,
	};

	return res.status(200).send(responseBody);
};

export const OAuthCallbackController = async (req: Request, res: Response) => {
	const { provider } = req.params;
	const { code } = req.body;

	const serviceResponse = await authServices.oauthCallbackService(
		provider as ProviderType["provider"],
		code,
	);

	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ProfileController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const serviceResponse = await authServices.profileService(user.email);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ListUsersController = async (_req: Request, res: Response) => {
	const serviceResponse = await authServices.listUsersService();
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const SetUserActiveController = async (req: Request, res: Response) => {
	const { id } = req.params;
	const { isActive } = req.body as { isActive: boolean };

	const serviceResponse = await authServices.setUserActiveService(
		Number(id),
		Boolean(isActive),
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const UpdateProfileController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const parsedBody = UpdateProfileBodySchema.safeParse(req.body);

	if (!parsedBody.success) {
		return handleAuthUploadError(
			res,
			parsedBody.error.issues[0]?.message ?? "Invalid profile update payload",
		);
	}

	let avatarUrl = parsedBody.data.avatar_url;
	const uploadedFile = (
		req as Request & {
			file?: { buffer: Buffer; originalname: string; mimetype: string };
		}
	).file;

	if (uploadedFile) {
		const uploaded = await fileStorageService.uploadFile({
			folder: `profiles-${user.id}`,
			file: {
				buffer: uploadedFile.buffer,
				filename: uploadedFile.originalname,
				mimeType: uploadedFile.mimetype,
			},
		});
		avatarUrl = uploaded.url;
	}

	const serviceResponse = await authServices.updateProfileService(user.email, {
		...parsedBody.data,
		...(avatarUrl ? { avatar_url: avatarUrl } : {}),
	});
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ChangePasswordController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const { body } = req;
	const serviceResponse = await authServices.changePasswordService(
		user.email,
		body,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
export const VerifyEmailController = async (req: Request, res: Response) => {
	const { email, otp } = req.body;
	const serviceResponse = await authServices.verifyOtpService(email, otp);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ResendOtpController = async (req: Request, res: Response) => {
	const { email } = req.body;
	const serviceResponse = await authServices.resendOtpService(email);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ForgotPasswordController = async (req: Request, res: Response) => {
	const { email } = req.body;
	const serviceResponse = await authServices.forgotPasswordService(email);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ResetPasswordController = async (req: Request, res: Response) => {
	const { token, newPassword } = req.body;
	const serviceResponse = await authServices.resetPasswordService(
		token,
		newPassword,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
