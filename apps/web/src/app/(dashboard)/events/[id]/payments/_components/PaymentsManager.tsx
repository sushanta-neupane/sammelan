"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { settleOfflinePayment } from "@/action/event.action";
import {
  formatCurrency,
  getPaymentCommission,
  getPaymentNetAmount,
} from "@/lib/revenue";
import type { EventPaymentType } from "@/lib/types/event.types";

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const statusClassName: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  initiated: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  failed: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  cancelled: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

export default function PaymentsManager({
  initialPayments,
}: {
  initialPayments: EventPaymentType[];
}) {
  const [payments, setPayments] = useState(initialPayments);
  const [isPending, startTransition] = useTransition();
  const completedPayments = payments.filter(
    (payment) => payment.status === "completed",
  );
  const grossRevenue = completedPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0,
  );
  const platformCommission = completedPayments.reduce(
    (sum, payment) => sum + getPaymentCommission(payment),
    0,
  );
  const netRevenue = completedPayments.reduce(
    (sum, payment) => sum + getPaymentNetAmount(payment),
    0,
  );

  const markAsPaid = (paymentId: string) => {
    startTransition(async () => {
      const response = await settleOfflinePayment(paymentId);

      if (!response.success || !response.data) {
        toast.error(response.message ?? "Failed to settle payment");
        return;
      }

      const updatedPayment = response.data;

      setPayments((current) =>
        current.map((payment) =>
          payment.id === paymentId ? updatedPayment : payment,
        ),
      );
      toast.success("Payment marked as paid and attendee ticket issued");
    });
  };

  return (
    <div className="space-y-4">
      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Total revenue
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {formatCurrency(grossRevenue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            From {completedPayments.length} completed payments
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Platform commission
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {formatCurrency(platformCommission)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Deducted from completed payments
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700/70">
            Net revenue
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-950">
            {formatCurrency(netRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-800/75">
            Organizer payout after commission
          </p>
        </div>
      </section>

      {payments.length === 0 ? (
        <div className="rounded-xl border border-border/60 bg-card p-8 text-sm text-muted-foreground">
          No payment records yet.
        </div>
      ) : (
        payments.map((payment) => (
          <div
            key={payment.id}
            className="rounded-xl border border-slate-200 bg-card p-5 shadow-sm"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold text-foreground">
                    {payment.userName ?? "Attendee"}
                  </p>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      statusClassName[payment.status] ??
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {payment.status.replace(/_/g, " ")}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {payment.method === "esewa" ? "eSewa" : "Pay at event"}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {payment.userEmail}
                </p>
                <p className="text-sm text-muted-foreground">
                  Registration: {payment.registrationStatus ?? "pending"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Created {formatDateTime(payment.createdAt)}
                </p>
              </div>

              <div className="space-y-2 text-right">
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(payment.amount)}
                </p>
                <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <p>
                    Commission:{" "}
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(getPaymentCommission(payment))}
                    </span>
                  </p>
                  <p>
                    Net to organizer:{" "}
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(getPaymentNetAmount(payment))}
                    </span>
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tx UUID: {payment.transactionUuid}
                </p>
                <p className="text-xs text-muted-foreground">
                  Ref:{" "}
                  {payment.transactionCode ?? payment.providerReference ?? "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Paid at: {formatDateTime(payment.paidAt)}
                </p>

                {payment.method === "pay_at_event" &&
                payment.status !== "completed" ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => markAsPaid(payment.id)}
                    className="inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    Mark as paid
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
