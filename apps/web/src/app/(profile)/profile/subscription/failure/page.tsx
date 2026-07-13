import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type FailurePageProps = {
  searchParams: Promise<{ reason?: string; paymentId?: string }>;
};

const REASON_COPY: Record<string, string> = {
  "missing-payment": "We couldn't locate your subscription payment.",
  "missing-payload": "eSewa did not return any confirmation data.",
  "invalid-payload": "eSewa response could not be decoded.",
  "validation-failed": "Payment validation failed. No charge was completed.",
  "status-not-complete": "eSewa reported the payment as incomplete.",
};

const SubscriptionFailurePage = async ({ searchParams }: FailurePageProps) => {
  const { reason } = await searchParams;
  const message = reason ? REASON_COPY[reason] : null;

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center">
      <AlertTriangle className="h-12 w-12 text-rose-500" />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        Upgrade did not complete
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {message ??
          "Your eSewa payment was not completed. No charges have been made."}
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/profile/subscription">Try again</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </section>
  );
};

export default SubscriptionFailurePage;
