"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { signUp } from "@/action/auth.action";
import InputField from "@/components/common/InputField";
import {
  PASSWORD_REQUIREMENTS_MESSAGE,
  validatePasswordStrength,
} from "@/lib/validation/password";

type RegisterFormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type OauthLinks = {
  google: string;
  apple: string;
};

const RegisterForm = ({ oauthLinks }: { oauthLinks: OauthLinks }) => {
  const router = useRouter();
  const uid = useId();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>();

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    const response = await signUp(data.name, data.email, data.password);
    if (response.success) {
      router.push(
        `/verify-otp?email=${encodeURIComponent(data.email)}&source=register`,
      );
    } else {
      setServerError(
        response.message || "Registration failed. Please try again.",
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col rounded-2xl px-6 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-bold text-primary mb-6">
          Sammelan
        </h1>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Create account</h2>
          <p className="text-gray-500 text-sm mt-1">
            Join us and start discovering events
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <InputField
            id={`${uid}-name`}
            label="Full name"
            placeholder="Jane Doe"
            type="text"
            labelClassName="mb-1"
            error={errors.name?.message}
            {...register("name", {
              required: "Name is required",
              minLength: {
                value: 2,
                message: "Name must be at least 2 characters",
              },
            })}
          />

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
              validate: validatePasswordStrength,
            })}
          />
          <p className="-mt-2 text-xs text-gray-500">
            {PASSWORD_REQUIREMENTS_MESSAGE}
          </p>

          <InputField
            id={`${uid}-confirmPassword`}
            label="Confirm password"
            placeholder="••••••••"
            type="password"
            labelClassName="mb-1"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword", {
              required: "Please confirm your password",
              validate: (val) =>
                val === watch("password") || "Passwords do not match",
            })}
          />

          {serverError && (
            <p className="text-xs text-red-500 text-center">{serverError}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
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
          Already have an account?{" "}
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

export default RegisterForm;
