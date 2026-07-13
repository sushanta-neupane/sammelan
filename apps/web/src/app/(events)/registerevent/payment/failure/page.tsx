import Link from "next/link";

export default async function EsewaPaymentFailurePage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  const { eventId } = await searchParams;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4">
      <div className="w-full rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-rose-600">
          Payment not completed
        </p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Registration is still pending
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          We could not verify your eSewa payment. If money was deducted, please
          try again or contact the organizer with your transaction details.
        </p>
        <Link
          href={eventId ? `/events/${eventId}` : "/"}
          className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
        >
          Back to event
        </Link>
      </div>
    </div>
  );
}
