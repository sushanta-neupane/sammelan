"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearAuthCookies as clearStoredAuthCookies,
  myFetch,
  saveAuthCookies,
} from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type {
  SignInResponse,
  UserType,
  VerifyOtpResponse,
} from "@/lib/types/auth.types";

const clearAuthCookies = async () => {
  await clearStoredAuthCookies();
};

export const handleLogoutAction = async () => {
  await clearAuthCookies();
  redirect("/login");
};

export const signIn = async (email: string, password: string) => {
  const response = await myFetch<SignInResponse>(END_POINTS.SIGN_IN, {
    method: "POST",
    body: JSON.stringify({ email, password }),
    headers: { "Content-Type": "application/json" },
  });

  if (response.success) {
    await saveAuthCookies({
      accessToken: response.data?.accessToken || response.data?.token,
      refreshToken: response.data?.refreshToken,
      user: response.data?.user,
    });
  }

  return response;
};

type OauthLinks = {
  google: string;
  apple: string;
};
export const oauthList = async () => {
  const response = await myFetch<OauthLinks>(`${END_POINTS.OAUTH_LINK}`);
  return response;
};

export const signUp = async (name: string, email: string, password: string) => {
  const response = await myFetch<SignInResponse>(END_POINTS.SIGN_UP, {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
    headers: { "Content-Type": "application/json" },
  });

  return response;
};

export const verifyEmailOtp = async (email: string, otp: string) => {
  return myFetch<VerifyOtpResponse>(END_POINTS.VERIFY_EMAIL, {
    method: "POST",
    body: JSON.stringify({ email, otp }),
    headers: { "Content-Type": "application/json" },
  });
};

export const resendEmailOtp = async (email: string) => {
  return myFetch<VerifyOtpResponse>(END_POINTS.RESEND_OTP, {
    method: "POST",
    body: JSON.stringify({ email }),
    headers: { "Content-Type": "application/json" },
  });
};

export const forgotPassword = async (email: string) => {
  return myFetch<null>(END_POINTS.FORGOT_PASSWORD, {
    method: "POST",
    body: JSON.stringify({ email }),
    headers: { "Content-Type": "application/json" },
  });
};

export const resetPassword = async (token: string, newPassword: string) => {
  return myFetch<null>(END_POINTS.RESET_PASSWORD, {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
    headers: { "Content-Type": "application/json" },
  });
};

export const getCookiesUser = async () => {
  const c = await cookies();
  const rawUser = c.get("user")?.value;
  if (!rawUser) return null;

  const user = JSON.parse(rawUser) as UserType["user"];

  return user;
};

export const getTokenAction = async () => {
  const c = await cookies();
  const token = c.get("token")?.value || "";
  return token;
};
