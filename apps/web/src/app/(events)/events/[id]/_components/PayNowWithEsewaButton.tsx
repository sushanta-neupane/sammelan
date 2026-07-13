"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { registerEventAction } from "@/action/event.action";

type PayNowWithEsewaButtonProps = {
  eventId: string;
};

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

export default function PayNowWithEsewaButton({
  eventId,
}: PayNowWithEsewaButtonProps) {
  const [submitting, setSubmitting] = useState(false);

  const handlePayNow = async () => {
    try {
      setSubmitting(true);

      const response = await registerEventAction(eventId, {
        paymentOption: "esewa",
      });

      if (!response.success) {
        toast.error(response.message || "Unable to start eSewa payment.");
        return;
      }

      if (
        response.data?.nextAction === "redirect_esewa" &&
        response.data.paymentForm
      ) {
        submitEsewaForm(response.data.paymentForm);
        return;
      }

      toast.error("eSewa payment could not be prepared.");
    } catch (error) {
      console.error("[event detail] failed to start eSewa payment", error);
      toast.error("Something went wrong while starting eSewa payment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handlePayNow}
      disabled={submitting}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#60BB46] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4ea53a] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {submitting ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Redirecting to eSewa...
        </>
      ) : (
        "Pay now with eSewa"
      )}
    </button>
  );
}
