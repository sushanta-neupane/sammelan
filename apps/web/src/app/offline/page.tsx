import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          Offline
        </p>
        <h1 className="mt-3 text-3xl font-display font-bold tracking-tight text-slate-950">
          You&apos;re offline right now
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          The app is installed and available, but this page needs a connection
          to load fresh data. Reconnect and try again.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
