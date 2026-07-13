"use client";

import { toast } from "sonner";
import type { ApiResponse } from "@/lib/api";

type PlanLimitErrorData = {
  code: "PLAN_EVENT_LIMIT" | "PLAN_ATTENDEE_LIMIT";
  plan: string;
  limit: number;
  current?: number;
  requested?: number;
};

const isPlanLimitData = (value: unknown): value is PlanLimitErrorData => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as { code?: unknown };
  return (
    candidate.code === "PLAN_EVENT_LIMIT" ||
    candidate.code === "PLAN_ATTENDEE_LIMIT"
  );
};

const goToSubscription = () => {
  if (typeof window !== "undefined") {
    window.location.href = "/profile/subscription";
  }
};

/**
 * Show a plan-limit toast with an Upgrade action when the API returns a
 * PLAN_EVENT_LIMIT / PLAN_ATTENDEE_LIMIT failure. Returns true if handled.
 */
export const handlePlanLimitError = <T>(response: ApiResponse<T>) => {
  if (response.success) return false;
  if (!isPlanLimitData(response.data)) return false;

  toast.error(response.message || "Plan limit reached", {
    description: "Upgrade to Premium to remove this limit.",
    action: {
      label: "Upgrade",
      onClick: goToSubscription,
    },
    duration: 7000,
  });

  return true;
};
