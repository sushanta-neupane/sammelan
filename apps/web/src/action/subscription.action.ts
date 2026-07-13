"use server";

import { revalidatePath } from "next/cache";
import { getCookies, myFetch } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";

export type PlanName = "free" | "premium";

export type MyPlanResponse = {
  plan: PlanName;
  effectivePlan: PlanName;
  planExpiresAt: string | null;
  usage: { activeEvents: number };
  limits: { maxEvents: number; maxAttendeesPerEvent: number };
  pricing: { premiumPriceNpr: number; durationDays: number };
};

export type UpgradePremiumResponse = {
  paymentId: string;
  paymentForm: {
    action: string;
    fields: Record<string, string>;
  };
};

export const getMyPlanAction = async () => {
  const token = await getCookies();
  return myFetch<MyPlanResponse>(END_POINTS.SUBSCRIPTION_ME, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });
};

export const initiatePremiumUpgradeAction = async () => {
  const token = await getCookies();
  const response = await myFetch<UpgradePremiumResponse>(
    END_POINTS.SUBSCRIPTION_UPGRADE,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    },
  );

  if (response.success) {
    revalidatePath("/account/subscription");
  }

  return response;
};
