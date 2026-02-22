import { Router as ExpressRouter } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

import { validateRequest } from "../../common/utils/httpHandlers";
import {
  RegisterController,
  LoginController,
  OAuthRedirectController,
  OAuthCallbackController,
  ProfileController,
  UpdateProfileController,
  ChangePasswordController,
} from "./auth.controller";
import { RegisterSchema, LoginSchema,  ProviderSchema, OAuthCallbackSchema, UpdateProfileSchema, ChangePasswordSchema } from "./auth.schema";
import { authenticate } from './auth.middleware';

export const authRegistry = new OpenAPIRegistry();
export const authRouter : ExpressRouter = ExpressRouter();


authRouter.post("/register", validateRequest(RegisterSchema), RegisterController);
authRouter.post("/login", validateRequest(LoginSchema), LoginController);
authRouter.get("/oauth/:provider",validateRequest(ProviderSchema), OAuthRedirectController);
authRouter.post("/oauth/:provider/callback",validateRequest(OAuthCallbackSchema), OAuthCallbackController);

authRouter.get("/profile", authenticate, ProfileController);
authRouter.patch("/profile", authenticate, validateRequest(UpdateProfileSchema), UpdateProfileController);
authRouter.patch("/change-password", authenticate, validateRequest(ChangePasswordSchema), ChangePasswordController);

