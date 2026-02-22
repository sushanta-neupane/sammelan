import type { Request, Response } from "express";
import * as authServices from "./auth.service";
import { env } from '@/common/utils/envConfig';
import { ProviderType } from './auth.schema';


// Email/password registration
export const RegisterController = async (req: Request, res: Response) => {
  const { body } = req;
  const serviceResponse = await authServices.registerUserService(body);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

// Email/password login
export const LoginController = async (req: Request, res: Response) => {
  const { body } = req;
  const serviceResponse = await authServices.loginUserService(body.email, body.password);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

// redirerect urls
export const OAuthRedirectController = (req: Request, res: Response) => {
  const { provider } = req.params;
  let redirectUrl = "";
  switch (provider) {
    case "google":
      redirectUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${env.GOOGLE_CLIENT_ID}` +
        `&redirect_uri=${env.GOOGLE_CALLBACK_URL}` +
        `&response_type=code` +
        `&scope=profile email`;
      break;

    case "apple":
      redirectUrl = `https://appleid.apple.com/auth/authorize?` +
        `client_id=${env.APPLE_CLIENT_ID}` +
        `&redirect_uri=${env.APPLE_CALLBACK_URL}` +
        `&response_type=code` +
        `&scope=name email`;
      break;

    default:
      return res.status(400).json({ message: "Unsupported provider" });
  }

  return res.json({
    provider,
    redirectUrl,
  });
};

export const OAuthCallbackController = async (req: Request, res: Response) => {
  const { provider } = req.params;
  const { code } = req.body;

  const serviceResponse = await authServices.oauthCallbackService(
    provider as ProviderType["provider"],
    code
  );

  return res.status(serviceResponse.statusCode).send(serviceResponse);
};


export const ProfileController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const serviceResponse = await authServices.profileService(user.email);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const UpdateProfileController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const { body } = req;
  const serviceResponse = await authServices.updateProfileService(user.email, body);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const ChangePasswordController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const { body } = req;
  const serviceResponse = await authServices.changePasswordService(user.email, body);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};