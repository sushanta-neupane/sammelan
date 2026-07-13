"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { forgotPassword } from "@/action/auth.action";
import InputField from "@/components/common/InputField";

type ForgotPasswordFormData = {
  email: string;
};

const ForgotPasswordForm = () => {
  const uid = useId();
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>();

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setServerError(null);
    setServerSuccess(null);

    const response = await forgotPassword(data.email);
    if (!response.success) {
      setServerError(response.message || "Unable to send reset link.");
      return;
    }

    setServerSuccess(
      response.message ||
        "If an account exists with this email, a password reset link has been sent.",
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col rounded-2xl px-9 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-bold text-primary mb-6">
          Sammelan
        </h1>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Forgot password</h2>
          <p className="text-gray-500 text-sm mt-1">
            Enter your email and we&apos;ll send you a reset link.
          </p>
        </div>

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
            {isSubmitting ? "Sending..." : "Send reset link"}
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

export default ForgotPasswordForm;
