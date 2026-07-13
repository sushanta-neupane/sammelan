"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { changePasswordAction } from "@/action/profile.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PASSWORD_REQUIREMENTS_MESSAGE,
  validatePasswordStrength,
} from "@/lib/validation/password";

type ChangePasswordForm = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type SecurityFormProps = {
  hasPassword: boolean;
};

export default function SecurityForm({ hasPassword }: SecurityFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);
  const [passwordIsSet, setPasswordIsSet] = useState(hasPassword);
  const uid = useId();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordForm>();

  const onSubmit = async (data: ChangePasswordForm) => {
    setServerError(null);
    setServerSuccess(null);

    const response = await changePasswordAction(
      passwordIsSet ? data.oldPassword : undefined,
      data.newPassword,
    );
    if (!response.success) {
      setServerError(response.message || "Failed to change password.");
      return;
    }

    setPasswordIsSet(true);
    setServerSuccess(
      passwordIsSet
        ? "Password changed successfully."
        : "Password set successfully. You can now sign in with this email and password.",
    );
    reset();
  };

  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <div>
          <h3 className="font-display text-base font-semibold text-foreground">
            {passwordIsSet ? "Change password" : "Set password"}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {passwordIsSet
              ? "Use your current password to set a new one."
              : "Create a password so this account can use Google or email sign-in."}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {passwordIsSet ? (
            <div className="space-y-2">
              <Label htmlFor={`${uid}-old-password`}>Current password</Label>
              <Input
                id={`${uid}-old-password`}
                type="password"
                {...register("oldPassword", {
                  required: passwordIsSet
                    ? "Current password is required"
                    : false,
                })}
              />
              {errors.oldPassword ? (
                <p className="text-xs text-destructive">
                  {errors.oldPassword.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`${uid}-new-password`}>New password</Label>
            <Input
              id={`${uid}-new-password`}
              type="password"
              {...register("newPassword", {
                required: "New password is required",
                validate: validatePasswordStrength,
              })}
            />
            {errors.newPassword ? (
              <p className="text-xs text-destructive">
                {errors.newPassword.message}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {PASSWORD_REQUIREMENTS_MESSAGE}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${uid}-confirm-password`}>
              Confirm new password
            </Label>
            <Input
              id={`${uid}-confirm-password`}
              type="password"
              {...register("confirmPassword", {
                required: "Please confirm your new password",
                validate: (value) =>
                  value === watch("newPassword") || "Passwords do not match",
              })}
            />
            {errors.confirmPassword ? (
              <p className="text-xs text-destructive">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          {serverError ? (
            <p className="text-sm text-destructive">{serverError}</p>
          ) : null}
          {serverSuccess ? (
            <p className="text-sm text-green-600">{serverSuccess}</p>
          ) : null}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Updating..."
              : passwordIsSet
                ? "Update password"
                : "Set password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
