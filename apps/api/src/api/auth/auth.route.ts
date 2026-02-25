import { Router as ExpressRouter } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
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
import {
  RegisterSchema,
  LoginSchema,
  ProviderSchema,
  OAuthCallbackSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
} from "./auth.schema";
import { authenticate } from "./auth.middleware";

export const authRegistry = new OpenAPIRegistry();
export const authRouter: ExpressRouter = ExpressRouter();

// ─── Bearer Security Scheme ───────────────────────────────────────────────────
const bearerAuth = authRegistry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

// ─── Common response schemas ──────────────────────────────────────────────────
const TokenResponseSchema = z.object({
  token: z.string().openapi({ description: "JWT access token" }),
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

const OAuthRedirectResponseSchema = z.object({
  provider: z.string().openapi({ description: "OAuth provider name (google | apple)" }),
  redirectUrl: z.string().url().openapi({ description: "URL to redirect the user to for OAuth login" }),
});

// ─── POST /auth/register ──────────────────────────────────────────────────────
authRegistry.registerPath({
  method: "post",
  path: "/api/auth/register",
  tags: ["Auth"],
  summary: "Register a new user",
  description: "Creates a new account using email and password and returns a JWT token.",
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
    ...createApiResponse(TokenResponseSchema, "User registered successfully", 201),
    ...createApiResponse(z.null(), "User already exists", 409),
  },
});

authRouter.post("/register", validateRequest(RegisterSchema), RegisterController);

// ─── POST /auth/login ─────────────────────────────────────────────────────────
authRegistry.registerPath({
  method: "post",
  path: "/api/auth/login",
  tags: ["Auth"],
  summary: "Login with email & password",
  description: "Authenticates an existing user with email and password and returns a JWT token.",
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

// ─── GET /auth/oauth/{provider} ───────────────────────────────────────────────
authRegistry.registerPath({
  method: "get",
  path: "/api/auth/oauth/{provider}",
  tags: ["Auth - OAuth"],
  summary: "Get OAuth redirect URL",
  description:
    "Returns the provider-specific OAuth authorization URL that the client should redirect the user to. Supported providers: `google`, `apple`.",
  security: [],
  request: {
    params: ProviderSchema.shape.params,
  },
  responses: {
    ...createApiResponse(OAuthRedirectResponseSchema, "OAuth redirect URL returned"),
    ...createApiResponse(z.null(), "Unsupported provider", 400),
  },
});

authRouter.get("/oauth/:provider", validateRequest(ProviderSchema), OAuthRedirectController);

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
  description: "Returns public profile information for the authenticated user. Requires a valid JWT bearer token.",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    ...createApiResponse(ProfileResponseSchema, "Profile fetched successfully"),
    ...createApiResponse(z.null(), "Unauthorized – missing or invalid token", 401),
    ...createApiResponse(z.null(), "User not found", 404),
  },
});

authRouter.get("/profile", authenticate, ProfileController);

// ─── PATCH /auth/profile ──────────────────────────────────────────────────────
authRegistry.registerPath({
  method: "patch",
  path: "/api/auth/profile",
  tags: ["Auth"],
  summary: "Update current user profile",
  description: "Updates the name and / or avatar URL of the authenticated user.",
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
    ...createApiResponse(z.null(), "Unauthorized – missing or invalid token", 401),
    ...createApiResponse(z.null(), "User not found", 404),
  },
});

authRouter.patch("/profile", authenticate, validateRequest(UpdateProfileSchema), UpdateProfileController);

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
    ...createApiResponse(z.null(), "Social login users cannot change password", 400),
    ...createApiResponse(z.null(), "User not found", 404),
  },
});

authRouter.patch(
  "/change-password",
  authenticate,
  validateRequest(ChangePasswordSchema),
  ChangePasswordController,
);
