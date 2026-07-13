"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { resetPassword } from "@/action/auth.action";
import InputField from "@/components/common/InputField";
import {
  PASSWORD_REQUIREMENTS_MESSAGE,
  validatePasswordStrength,
} from "@/lib/validation/password";

type ResetPasswordFormData = {
  newPassword: string;
  confirmPassword: string;
};

const ResetPasswordForm = () => {
  const uid = useId();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>();

  const onSubmit = async (data: ResetPasswordFormData) => {
    setServerError(null);
    setServerSuccess(null);

    if (!token) {
      setServerError("Missing or invalid reset token.");
      return;
    }

    const response = await resetPassword(token, data.newPassword);
    if (!response.success) {
      setServerError(response.message || "Failed to reset password.");
      return;
    }

    setServerSuccess("Password reset successful. Redirecting to login...");
    setTimeout(() => router.push("/login"), 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col rounded-2xl px-9 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-bold text-primary mb-6">
          Sammelan
        </h1>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Reset password</h2>
          <p className="text-gray-500 text-sm mt-1">
            Set a new password for your account.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <InputField
            id={`${uid}-new-password`}
            label="New password"
            placeholder="••••••••"
            type="password"
            labelClassName="mb-1"
            error={errors.newPassword?.message}
            {...register("newPassword", {
              required: "New password is required",
              validate: validatePasswordStrength,
            })}
          />
          <p className="-mt-2 text-xs text-gray-500">
            {PASSWORD_REQUIREMENTS_MESSAGE}
          </p>

          <InputField
            id={`${uid}-confirm-password`}
            label="Confirm new password"
            placeholder="••••••••"
            type="password"
            labelClassName="mb-1"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword", {
              required: "Please confirm your password",
              validate: (value) =>
                value === watch("newPassword") || "Passwords do not match",
            })}
          />

          {serverError && (
            <p className="text-xs text-red-500 text-center">{serverError}</p>
          )}
          {serverSuccess && (
            <p className="text-xs text-green-600 text-center">
              {serverSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Resetting..." : "Reset password"}
          </button>
        </form>

        <p className="text-xs text-center text-gray-500 mt-6">
          Back to{" "}
          <Link
            href="/login"
            className="text-primary font-semibold hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPasswordForm;
