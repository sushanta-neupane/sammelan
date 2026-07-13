import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const SubscriptionSuccessPage = () => {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/60 px-6 py-12 text-center">
      <CheckCircle2 className="h-12 w-12 text-emerald-500" />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        Welcome to Premium
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Your payment was successful. You can now create unlimited events with
        higher attendee caps.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/dashboard/create">Create an event</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/profile/subscription">View plan</Link>
        </Button>
      </div>
    </section>
  );
};

export default SubscriptionSuccessPage;
