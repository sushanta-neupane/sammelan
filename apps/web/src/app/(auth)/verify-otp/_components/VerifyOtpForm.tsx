"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { resendEmailOtp, verifyEmailOtp } from "@/action/auth.action";
import InputField from "@/components/common/InputField";

type VerifyOtpFormData = {
  otp: string;
};

const VerifyOtpForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = useId();

  const email = useMemo(() => searchParams.get("email") || "", [searchParams]);
  const source = searchParams.get("source");
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(
    source === "login"
      ? "Your email is not verified yet. Enter the OTP sent to your email."
      : null,
  );
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpFormData>();

  const onSubmit = async (data: VerifyOtpFormData) => {
    setServerError(null);
    setServerSuccess(null);

    if (!email) {
      setServerError("Missing email. Please register again.");
      return;
    }

    const response = await verifyEmailOtp(email, data.otp);
    if (response.success) {
      router.push("/login?verified=1");
      return;
    }

    setServerError(
      response.message || "OTP verification failed. Please try again.",
    );
  };

  const handleResendOtp = async () => {
    setServerError(null);
    setServerSuccess(null);

    if (!email) {
      setServerError("Missing email. Please register again.");
      return;
    }

    setIsResending(true);
    const response = await resendEmailOtp(email);
    setIsResending(false);

    if (response.success) {
      setServerSuccess("A new OTP has been sent to your email.");
      return;
    }

    setServerError(
      response.message || "Failed to resend OTP. Please try again.",
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col rounded-2xl px-9 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-bold text-primary mb-6">
          Sammelan
        </h1>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Verify your email
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Enter the 6-digit OTP sent to
            {email ? (
              <span className="font-semibold text-gray-700"> {email}</span>
            ) : (
              " your email"
            )}
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <InputField
            id={`${uid}-otp`}
            label="OTP code"
            placeholder="123456"
            type="text"
            labelClassName="mb-1"
            error={errors.otp?.message}
            {...register("otp", {
              required: "OTP is required",
              pattern: {
                value: /^\d{6}$/,
                message: "OTP must be exactly 6 digits",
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
            {isSubmitting ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResendOtp}
          disabled={isResending}
          className="mt-4 text-sm font-semibold text-primary hover:underline disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isResending ? "Sending OTP..." : "Resend OTP"}
        </button>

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

export default VerifyOtpForm;
