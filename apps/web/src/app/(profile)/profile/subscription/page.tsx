import { Check, Crown } from "lucide-react";
import { getMyPlanAction } from "@/action/subscription.action";
import UpgradePremiumButton from "./_components/UpgradePremiumButton";

const formatExpiry = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const FREE_FEATURES = [
  "Up to 2 active events",
  "Up to 50 attendees per event",
  "QR ticketing & check-in",
  "Standard platform fee on paid tickets",
];

const PREMIUM_FEATURES = [
  "Everything in Free, plus…",
  "Unlimited active events",
  "Unlimited attendees per event",
  "Eligible to promote events as Featured",
  "Reduced platform fee on paid tickets",
  "Priority support",
];

const SubscriptionPage = async () => {
  const planResponse = await getMyPlanAction();
  const plan = planResponse.success ? planResponse.data : null;

  const isPremium = plan?.effectivePlan === "premium";
  const premiumPrice = plan?.pricing.premiumPriceNpr ?? 500;
  const durationDays = plan?.pricing.durationDays ?? 365;
  const eventsUsed = plan?.usage.activeEvents ?? 0;
  const eventsLimit = plan?.limits.maxEvents ?? 2;
  const expiry = formatExpiry(plan?.planExpiresAt ?? null);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">
          Subscription
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick the plan that fits how you run events.
        </p>
      </div>

      {/* Active premium status — shown only when premium */}
      {isPremium && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/70 bg-amber-50/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Crown className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-medium text-amber-800">
              Premium plan active
            </span>
            {expiry ? (
              <span className="text-xs text-amber-600">· Renews {expiry}</span>
            ) : null}
          </div>
          <span className="text-xs text-amber-700">
            {eventsUsed} / {Number.isFinite(eventsLimit) ? eventsLimit : "∞"}{" "}
            events used
          </span>
        </div>
      )}

      {/* Plan cards */}
      <div className="grid gap-5 sm:grid-cols-2">
        {/* ── Free ── */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Free plan
            </p>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold tracking-tight text-foreground">
                Rs. 0
              </span>
              <span className="text-sm text-muted-foreground">/ month</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Get started with limited events and attendees.
            </p>
            <button
              type="button"
              disabled
              className="mt-5 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-sm font-medium text-slate-400"
            >
              {isPremium ? "Available after expiry" : "Current plan"}
            </button>
          </div>

          <div className="flex-1 border-t border-slate-100 px-6 py-5">
            <p className="mb-3.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Features
            </p>
            <ul className="space-y-2.5">
              {FREE_FEATURES.map((f) => (
                <PlanFeature key={f}>{f}</PlanFeature>
              ))}
            </ul>
          </div>
        </div>

        {/* ── Premium (featured) ── */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-primary/25 bg-white shadow-lg">
          {/* Gradient header — plan name + price */}
          <div className="bg-linear-to-br from-primary to-primary/80 p-6 text-white">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
                Premium plan
              </p>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Recommended
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold tracking-tight">
                Rs. {premiumPrice}
              </span>
              <span className="text-sm text-white/60">
                / {durationDays === 365 ? "year" : `${durationDays} days`}
              </span>
            </div>
            <p className="mt-2 text-sm text-white/65">
              For organizers who run multiple events.
            </p>
          </div>

          {/* CTA */}
          <div className="border-b border-slate-100 px-6 py-4">
            {isPremium ? (
              <button
                type="button"
                disabled
                className="w-full rounded-lg bg-primary/10 py-2 text-sm font-medium text-primary"
              >
                You&apos;re on Premium
              </button>
            ) : (
              <UpgradePremiumButton fullWidth />
            )}
          </div>

          {/* Features */}
          <div className="flex-1 px-6 py-5">
            <p className="mb-3.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Features
            </p>
            <ul className="space-y-2.5">
              {PREMIUM_FEATURES.map((f, i) => (
                <PlanFeature key={f} highlighted={i > 0} muted={i === 0}>
                  {f}
                </PlanFeature>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Payments are processed through eSewa. A platform fee applies to each
        paid ticket sold on your events.
      </p>
    </div>
  );
};

function PlanFeature({
  children,
  highlighted = false,
  muted = false,
}: {
  children: React.ReactNode;
  highlighted?: boolean;
  muted?: boolean;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Check
        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
          highlighted ? "text-primary" : "text-slate-300"
        }`}
        strokeWidth={2.5}
      />
      <span
        className={`text-sm ${
          muted ? "italic text-muted-foreground" : "text-muted-foreground"
        }`}
      >
        {children}
      </span>
    </li>
  );
}

export default SubscriptionPage;
