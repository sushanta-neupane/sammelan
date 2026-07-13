import { env } from "@/env";

export const END_POINTS = {
  SIGN_IN: `${env.API_URL}/auth/login`,
  REFRESH_TOKEN: `${env.API_URL}/auth/refresh`,
  SIGN_UP: `${env.API_URL}/auth/register`,
  VERIFY_EMAIL: `${env.API_URL}/auth/verify-email`,
  RESEND_OTP: `${env.API_URL}/auth/resend-otp`,
  FORGOT_PASSWORD: `${env.API_URL}/auth/forgot-password`,
  RESET_PASSWORD: `${env.API_URL}/auth/reset-password`,
  GET_USER_PROFILE: `${env.API_URL}/auth/profile`,
  CHANGE_PASSWORD: `${env.API_URL}/auth/change-password`,
  OAUTH_LINK: `${env.API_URL}/auth/oauth/providers`,
  OAUTH_LOGIN_GOOGLE: `${env.API_URL}/auth/oauth/google/callback`,

  // Event endpoints
  EVENT: `${env.API_URL}/event`,
  CREATE_EVENT: `${env.API_URL}/event`,
  GET_PUBLISHED_EVENTS: `${env.API_URL}/event/published`,
  GET_NEARBY_EVENTS: `${env.API_URL}/event/nearby`,
  GET_FEATURED_EVENTS: `${env.API_URL}/event/featured`,
  GET_UPCOMING_EVENTS: `${env.API_URL}/event/upcoming`,
  GET_MY_EVENTS: `${env.API_URL}/event/my`,
  GET_EVENT_BY_ID: `${env.API_URL}/event`,
  UPDATE_EVENT: `${env.API_URL}/event`,
  DELETE_EVENT: `${env.API_URL}/event`,
  UPDATE_EVENT_STATUS: `${env.API_URL}/event`,

  WISHLIST: `${env.API_URL}/wishlist`,
  COLLABORATOR: `${env.API_URL}/collaborator`,
  CHECK_IN: `${env.API_URL}/ticket/check-in`,
  SUB_EVENTS: `${env.API_URL}/event`,
  SUB_EVENT: `${env.API_URL}/sub-events`,
  REGISTRATION_SUB_EVENTS: `${env.API_URL}/registrations`,
  MY_REGISTRATIONS: `${env.API_URL}/event/registrations/my-registrations`,
  SUB_EVENT_SCAN: `${env.API_URL}/sub-event-passes/scan`,
  PAYMENTS: `${env.API_URL}/event`,
  PAYMENT_SETTLE: `${env.API_URL}/payments`,

  SUBSCRIPTION_ME: `${env.API_URL}/subscriptions/me`,
  SUBSCRIPTION_UPGRADE: `${env.API_URL}/subscriptions/upgrade`,

  // Admin endpoints
  ADMIN_USERS: `${env.API_URL}/auth/users`,
  ADMIN_USER_ACTIVE: `${env.API_URL}/auth/users`,
  ADMIN_EVENTS: `${env.API_URL}/event/admin/all`,
  ADMIN_EVENT_ACTIVE: `${env.API_URL}/event/admin`,

  // Add other endpoints as needed
};

export default END_POINTS;
