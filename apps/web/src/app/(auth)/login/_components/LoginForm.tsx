"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { signIn } from "@/action/auth.action";
import InputField from "@/components/common/InputField";

type LoginFormData = {
  email: string;
  password: string;
};

type OauthLinks = {
  google: string;
  apple: string;
};

// Where each role lands right after login. Anyone not listed here (regular
// users) browses events first.
const ROLE_HOME: Record<string, string> = {
  organizer: "/dashboard",
  admin: "/admin",
};
const DEFAULT_HOME = "/events";

const LoginForm = ({ oauthLinks }: { oauthLinks: OauthLinks }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRecentlyVerified = searchParams.get("verified") === "1";
  const oauthError = searchParams.get("oauth_error");
  const oauthProvider = searchParams.get("oauth");

  const uid = useId();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>();

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    const response = await signIn(data.email, data.password);
    if (response.success) {
      const role = response.data?.user?.role;
      const roleHome = role ? (ROLE_HOME[role] ?? DEFAULT_HOME) : DEFAULT_HOME;
      const redirectUrl = searchParams.get("redirect") || roleHome;
      router.push(redirectUrl);
    } else {
      if (
        response.statusCode === 403 &&
        response.data?.requiresVerification &&
        response.data?.email
      ) {
        router.push(
          `/verify-otp?email=${encodeURIComponent(response.data.email)}&source=login`,
        );
        return;
      }
      setServerError(
        response.message || "Invalid email or password. Please try again.",
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col rounded-2xl px-9 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-bold text-primary mb-6">
          Sammelan
        </h1>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="text-gray-500 text-sm mt-1">
            Sign in to your account to continue
          </p>
        </div>

        {isRecentlyVerified && (
          <p className="text-xs text-green-600 text-center mb-4">
            Email verified successfully. You can log in now.
          </p>
        )}

        {oauthError && oauthProvider === "google" && (
          <p className="text-xs text-red-500 text-center mb-4">
            {oauthError === "method_mismatch"
              ? "This email is registered with a different login method. Please use your original sign-in method."
              : oauthError === "expired_code"
                ? "Google login link expired or already used. Please try Google sign-in again."
                : oauthError === "cancelled"
                  ? "Google sign-in was cancelled."
                  : oauthError === "missing_code"
                    ? "Google sign-in failed. Authorization code is missing."
                    : "Google sign-in failed. Please try again."}
          </p>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <InputField
            id={`${uid}-email`}
            label="Email"
            placeholder="you@example.com"
            type="email"
            labelClassName="mb-1"
            error={errors.email?.message}
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email",
              },
            })}
          />

          <InputField
            id={`${uid}-password`}
            label="Password"
            placeholder="••••••••"
            type="password"
            labelClassName="mb-1"
            error={errors.password?.message}
            {...register("password", {
              required: "Password is required",
              minLength: {
                value: 6,
                message: "Password must be at least 6 characters",
              },
            })}
          />

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs text-primary hover:underline font-medium"
            >
              Forgot password?
            </Link>
          </div>

          {serverError && (
            <p className="text-xs text-red-500 text-center">{serverError}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400">or continue with</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <a
          href={oauthLinks.google}
          className="flex items-center justify-center gap-3 w-full py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
        >
          <Image
            src="/assets/google.webp"
            alt="Google"
            width={18}
            height={18}
          />
          Continue with Google
        </a>

        <p className="text-xs text-center text-gray-500 mt-6">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="text-primary font-semibold hover:underline"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginForm;
