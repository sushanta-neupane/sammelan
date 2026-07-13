import type { EventPaymentType } from "@/lib/types/event.types";

export const PLATFORM_COMMISSION_RATE = 0.1;

export const calculatePlatformCommission = (amount: number) =>
  Math.round(amount * PLATFORM_COMMISSION_RATE);

export const getPaymentCommission = (payment: EventPaymentType) =>
  payment.platformCommission ?? calculatePlatformCommission(payment.amount);

export const getPaymentNetAmount = (payment: EventPaymentType) =>
  payment.netAmount ?? payment.amount - getPaymentCommission(payment);

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 0,
  }).format(amount);
