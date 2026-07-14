import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";
import {
	AUTH_PROVIDERS,
	type OAuthProvider,
	type UserRole,
} from "@/common/constants/user";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { env } from "@/common/utils/envConfig";
import {
	generateAccessToken,
	generateRefreshToken,
	generateResetPasswordToken,
	verifyRefreshToken,
	verifyResetPasswordToken,
} from "@/common/utils/jwt";
import { sendEmail } from "@/common/utils/nodemailer";
import {
	createOAuthUser,
	findAllUsers,
	findPublicUserById,
	findUserByEmail,
	findUserBySocialId,
	insertUser,
	setEmailOtp,
	updateLastLogin,
	updateUser,
	verifyUserEmail,
} from "./auth.model";
import { oauthManager } from "./strategies/strategy.manager";

const BCRYPT_COST = env.isDevelopment ? 4 : 10;
const OTP_EXPIRY_MINUTES = 10;

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : "Internal Server Error";

const generateEmailOtp = () =>
	Math.floor(100000 + Math.random() * 900000).toString();

const getOtpExpiryDate = () => {
	const expiryDate = new Date();
	expiryDate.setMinutes(expiryDate.getMinutes() + OTP_EXPIRY_MINUTES);
	return expiryDate;
};

const sendOtpVerificationEmail = async (email: string, otpCode: string) => {
	await sendEmail({
		to: email,
		subject: "Your Email Verification OTP",
		html: `
      <h1>Verify your email</h1>
      <p>Your verification code is:</p>
      <h2 style="letter-spacing: 4px;">${otpCode}</h2>
      <p>This OTP will expire in ${OTP_EXPIRY_MINUTES} minutes.</p>
    `,
	});
};

const buildAuthPayload = (user: {
	id: number;
	email: string;
	role: UserRole;
	password?: string | null;
}) => {
	const accessToken = generateAccessToken(user);
	const refreshToken = generateRefreshToken(user);
	const { password: _password, ...publicUser } = user;

	return {
		user: {
			...publicUser,
			hasPassword: Boolean(user.password),
		},
		token: accessToken,
		accessToken,
		refreshToken,
	};
};

export const registerUserService = async (data: {
	email: string;
	password: string;
	name?: string;
}) => {
	try {
		const existing = await findUserByEmail(data.email);
		if (existing) {
			return ServiceResponse().failure(
				"User already exists",
				null,
				StatusCodes.CONFLICT,
			);
		}

		const hashedPassword = await bcrypt.hash(data.password, BCRYPT_COST);
		const otpCode = generateEmailOtp();
		const otpHash = await bcrypt.hash(otpCode, BCRYPT_COST);
		const otpExpiresAt = getOtpExpiryDate();

		const user = await insertUser({
			...data,
			password: hashedPassword,
			provider: "email",
			isVerified: false,
			emailOtpHash: otpHash,
			emailOtpExpiresAt: otpExpiresAt,
		});

		await sendOtpVerificationEmail(data.email, otpCode);

		return ServiceResponse().success(
			"User registered successfully. OTP sent to your email.",
			{ email: user[0].email },
			StatusCodes.CREATED,
		);
	} catch (_err: unknown) {
		return ServiceResponse().failure(
			"Invalid or expired refresh token",
			null,
			StatusCodes.UNAUTHORIZED,
		);
	}
};

export const verifyOtpService = async (email: string, otp: string) => {
	try {
		const user = await findUserByEmail(email);
		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (user.isVerified) {
			return ServiceResponse().success(
				"Email already verified",
				{ email: user.email },
				StatusCodes.OK,
			);
		}

		if (!user.emailOtpHash || !user.emailOtpExpiresAt) {
			return ServiceResponse().failure(
				"OTP not found. Please request a new OTP.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (user.emailOtpExpiresAt < new Date()) {
			return ServiceResponse().failure(
				"OTP has expired. Please request a new OTP.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const isOtpValid = await bcrypt.compare(otp, user.emailOtpHash);
		if (!isOtpValid) {
			return ServiceResponse().failure(
				"Invalid OTP code",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		await verifyUserEmail(user.email);

		return ServiceResponse().success(
			"Email verified successfully",
			{ email: user.email },
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const resendOtpService = async (email: string) => {
	try {
		const user = await findUserByEmail(email);
		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (user.isVerified) {
			return ServiceResponse().failure(
				"Email is already verified",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const otpCode = generateEmailOtp();
		const otpHash = await bcrypt.hash(otpCode, BCRYPT_COST);
		const otpExpiresAt = getOtpExpiryDate();
		await setEmailOtp(user.id, otpHash, otpExpiresAt);

		await sendOtpVerificationEmail(user.email, otpCode);

		return ServiceResponse().success(
			"OTP sent successfully",
			{ email: user.email },
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const listUsersService = async () => {
	try {
		const users = await findAllUsers();

		return ServiceResponse().success(
			"Users fetched successfully",
			users,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const setUserActiveService = async (
	userId: number,
	isActive: boolean,
) => {
	try {
		const updated = await updateUser(userId, { isActive });
		if (!updated.length) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const publicUser = await findPublicUserById(userId);
		return ServiceResponse().success(
			"User updated successfully",
			publicUser,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const loginUserService = async (email: string, password: string) => {
	try {
		const user = await findUserByEmail(email);
		if (!user) {
			return ServiceResponse().failure(
				"Invalid Credentials",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (!user.password) {
			return ServiceResponse().failure(
				"Please continue with your social login provider.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (!user.isActive) {
			return ServiceResponse().failure(
				"User account is inactive",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const isValid = await bcrypt.compare(password, user.password);
		if (!isValid) {
			return ServiceResponse().failure(
				"Invalid Credentials",
				null,
				StatusCodes.UNAUTHORIZED,
			);
		}

		if (!user.isVerified) {
			await resendOtpService(user.email);
			return ServiceResponse().failure(
				"Please verify your email before logging in. A new OTP was sent to your email.",
				{ email: user.email, requiresVerification: true },
				StatusCodes.FORBIDDEN,
			);
		}

		await updateLastLogin(user.id);
		return ServiceResponse().success(
			"Login successful",
			buildAuthPayload(user),
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const oauthCallbackService = async (
	provider: OAuthProvider,
	code: string,
) => {
	try {
		const strategy = oauthManager.getStrategy(provider);
		const { email, name, id, avatar_url } = await strategy.verify(code);
		const existingUser = await findUserBySocialId(provider, id);

		if (existingUser) {
			if (existingUser.provider === AUTH_PROVIDERS[0]) {
				return ServiceResponse().failure(
					"User already exists with different provider",
					null,
					StatusCodes.CONFLICT,
				);
			}
			await updateLastLogin(existingUser.id);
			return ServiceResponse().success(
				"OAuth login successful",
				buildAuthPayload(existingUser),
				StatusCodes.OK,
			);
		}

		const existingEmailUser = await findUserByEmail(email);
		if (existingEmailUser) {
			if (
				existingEmailUser.provider !== "email" &&
				existingEmailUser.provider !== provider
			) {
				return ServiceResponse().failure(
					"An account with this email already exists with a different login method. Please use your original login method.",
					null,
					StatusCodes.CONFLICT,
				);
			}

			const [updatedUser] = await updateUser(existingEmailUser.id, {
				provider,
				socialId: id,
				avatarUrl: avatar_url ?? existingEmailUser.avatarUrl ?? null,
				name: name ?? existingEmailUser.name ?? null,
				isVerified: true,
			});

			await updateLastLogin(existingEmailUser.id);
			return ServiceResponse().success(
				"OAuth login successful",
				buildAuthPayload(updatedUser),
				StatusCodes.OK,
			);
		}

		const newUser = await createOAuthUser({
			email,
			name,
			avatar_url,
			provider,
			providerId: id,
		});
		return ServiceResponse().success(
			"OAuth login successful",
			buildAuthPayload(newUser[0]),
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const refreshTokenService = async (refreshToken: string) => {
	try {
		const decoded = verifyRefreshToken(refreshToken);
		const user = await findUserByEmail(decoded.email);

		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (!user.isActive) {
			return ServiceResponse().failure(
				"User account is inactive",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		return ServiceResponse().success(
			"Token refreshed successfully",
			buildAuthPayload(user),
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const profileService = async (email: string) => {
	try {
		const user = await findUserByEmail(email);

		if (user) {
			const { password: _password, ...existingUser } = user;
			await updateLastLogin(existingUser.id);
			return ServiceResponse().success(
				"Profile fetched successfully",
				{ user: { ...existingUser, hasPassword: Boolean(user.password) } },
				StatusCodes.OK,
			);
		}
		return ServiceResponse().failure(
			"User not found",
			null,
			StatusCodes.NOT_FOUND,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const updateProfileService = async (
	email: string,
	data: { name?: string; avatar_url?: string },
) => {
	try {
		const user = await findUserByEmail(email);
		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const updatedUser = await updateUser(user.id, {
			...(typeof data.name === "string" ? { name: data.name } : {}),
			...(typeof data.avatar_url === "string"
				? { avatarUrl: data.avatar_url }
				: {}),
		});
		const { password: _password, ...userWithoutPassword } = updatedUser[0];

		return ServiceResponse().success(
			"Profile updated successfully",
			{
				user: {
					...userWithoutPassword,
					hasPassword: Boolean(updatedUser[0].password),
				},
			},
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const changePasswordService = async (
	email: string,
	data: { oldPassword?: string; newPassword: string },
) => {
	try {
		const user = await findUserByEmail(email);
		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (user.password) {
			if (!data.oldPassword) {
				return ServiceResponse().failure(
					"Current password is required",
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			const isValid = await bcrypt.compare(data.oldPassword, user.password);
			if (!isValid) {
				return ServiceResponse().failure(
					"Invalid old password",
					null,
					StatusCodes.UNAUTHORIZED,
				);
			}
		}

		const hashedPassword = await bcrypt.hash(data.newPassword, BCRYPT_COST);
		await updateUser(user.id, { password: hashedPassword });

		return ServiceResponse().success(
			"Password changed successfully",
			null,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const forgotPasswordService = async (email: string) => {
	try {
		const user = await findUserByEmail(email);

		// Prevent account enumeration: return success even when user does not exist.
		if (!user) {
			return ServiceResponse().success(
				"If an account exists with this email, a password reset link has been sent.",
				null,
				StatusCodes.OK,
			);
		}

		if (!user.password) {
			return ServiceResponse().failure(
				"This account uses social login. Please sign in with your provider.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const resetToken = generateResetPasswordToken(user.email);
		const resetLink = `${env.WEB_URL}/reset-password?token=${resetToken}`;

		await sendEmail({
			to: user.email,
			subject: "Reset your password",
			html: `
        <h1>Password reset</h1>
        <p>Click the link below to reset your password:</p>
        <a href="${resetLink}">${resetLink}</a>
        <p>This link expires in 15 minutes.</p>
      `,
		});

		return ServiceResponse().success(
			"If an account exists with this email, a password reset link has been sent.",
			null,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		return ServiceResponse().failure(
			getErrorMessage(err),
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const resetPasswordService = async (
	token: string,
	newPassword: string,
) => {
	try {
		const decoded = verifyResetPasswordToken(token);
		const user = await findUserByEmail(decoded.email!);

		if (!user) {
			return ServiceResponse().failure(
				"User not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (!user.password) {
			return ServiceResponse().failure(
				"Social login users cannot reset password here.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_COST);
		await updateUser(user.id, { password: hashedPassword });

		return ServiceResponse().success(
			"Password reset successfully. Please log in.",
			null,
			StatusCodes.OK,
		);
	} catch (_err: unknown) {
		return ServiceResponse().failure(
			"Invalid or expired reset token",
			null,
			StatusCodes.BAD_REQUEST,
		);
	}
};
