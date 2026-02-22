import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";
import { OAUTH_PROVIDERS } from "@/common/constants/user";

extendZodWithOpenApi(z);

// Register schema
export const RegisterSchema = BodySchema(
  z.object({
    email: z.string().email().openapi("User email"),  
    password: z.string().min(6).openapi("User password"),
  })
);

export const ProviderSchema = ParamsSchema(
  z.object({
    provider: z.enum(OAUTH_PROVIDERS).openapi("OAuth provider"),
  })
)

// OAuth callback body
export const OAuthCallbackSchema = BodySchema(
  z.object({
    code: z.string().openapi("OAuth authorization code"),
 
  })
);





// Login schema
export const LoginSchema = BodySchema(
  z.object({
    email: z.string().email().openapi("User email"),
    password: z.string().openapi("User password"),
  })
);

// Update Profile schema
export const UpdateProfileSchema = BodySchema(
  z.object({
    name: z.string().optional().openapi("User name"),
    avatar_url: z.string().url().optional().openapi("Avatar URL"),
  })
);

// Change Password schema
export const ChangePasswordSchema = BodySchema(
  z.object({
    oldPassword: z.string().openapi("Old password"),
    newPassword: z.string().min(6).openapi("New password"),
  })
);



export type RegisterType = z.infer<typeof RegisterSchema>["body"];
export type LoginType = z.infer<typeof LoginSchema>["body"];
export type ProviderType = z.infer<typeof ProviderSchema>["params"];
export type OAuthCallbackType = z.infer<typeof OAuthCallbackSchema>["body"];
export type UpdateProfileType = z.infer<typeof UpdateProfileSchema>["body"];
export type ChangePasswordType = z.infer<typeof ChangePasswordSchema>["body"];
