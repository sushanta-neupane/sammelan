"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { initiatePremiumUpgradeAction } from "@/action/subscription.action";
import { Button } from "@/components/ui/button";

const submitEsewaForm = (paymentForm: {
  action: string;
  fields: Record<string, string>;
}) => {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = paymentForm.action;

  for (const [name, value] of Object.entries(paymentForm.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
};

type UpgradePremiumButtonProps = {
  disabled?: boolean;
  label?: string;
  fullWidth?: boolean;
};

export default function UpgradePremiumButton({
  disabled,
  label = "Upgrade to Premium",
  fullWidth = false,
}: UpgradePremiumButtonProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleUpgrade = async () => {
    try {
      setSubmitting(true);
      const response = await initiatePremiumUpgradeAction();

      if (!response.success || !response.data?.paymentForm) {
        toast.error(response.message || "Could not start upgrade.");
        return;
      }

      submitEsewaForm(response.data.paymentForm);
    } catch (error) {
      console.error("[upgrade] failed", error);
      toast.error("Something went wrong while starting eSewa.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={handleUpgrade}
      disabled={disabled || submitting}
      className={`bg-[#60BB46] hover:bg-[#4ea53a] ${fullWidth ? "w-full" : ""}`}
    >
      {submitting ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Redirecting to eSewa...
        </>
      ) : (
        label
      )}
    </Button>
  );
}
