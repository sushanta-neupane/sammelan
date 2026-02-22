export const USER_ROLES = ["user", "admin", "organizer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const AUTH_PROVIDERS = ["email", "google", "apple"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export const OAUTH_PROVIDERS = ["google", "apple"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];
