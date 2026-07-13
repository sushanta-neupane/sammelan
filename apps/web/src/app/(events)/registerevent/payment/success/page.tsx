import Link from "next/link";

export default async function EsewaPaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  const { eventId } = await searchParams;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4">
      <div className="w-full rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-emerald-600">
          Payment successful
        </p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          You’re registered
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Your eSewa payment was verified and your registration has been
          completed. Your ticket email should arrive shortly.
        </p>
        <Link
          href={eventId ? `/events/${eventId}` : "/"}
          className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
        >
          Go to event
        </Link>
      </div>
    </div>
  );
}
