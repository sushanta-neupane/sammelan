import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_50%_0%,hsl(var(--primary)/0.18)_0%,transparent_70%)]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute top-[10%] left-[8%] size-16 rounded-full bg-primary/10 blur-sm" />
        <div className="absolute top-[20%] right-[12%] size-12 rounded-lg bg-primary/8 rotate-12 blur-sm" />
        <div className="absolute bottom-[15%] left-[15%] size-10 rounded-full bg-primary/10 blur-sm" />
        <div className="absolute bottom-[25%] right-[8%] size-14 rounded-lg bg-primary/6 -rotate-12 blur-sm" />
        <div className="absolute top-[45%] left-[6%] size-8 rounded-full bg-muted-foreground/5 blur-sm" />
        <div className="absolute top-[35%] right-[5%] size-20 rounded-full bg-primary/5 blur-md" />
      </div>

      <div className="px-6 pt-24 pb-18 sm:pt-32 sm:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-4 py-1 text-sm text-muted-foreground shadow-xs backdrop-blur">
            <Sparkles className="size-4 text-primary" />
            <span>Designed like Eventjoy Kit</span>
          </div>

          <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05] text-foreground">
            Run{" "}
            <span className="relative inline-block">
              <span className="relative z-10 text-primary">beautiful</span>
              <span className="absolute -bottom-2 left-0 h-3 w-full rounded-full bg-primary/15 -rotate-1" />
            </span>{" "}
            events without the chaos.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-muted-foreground leading-relaxed">
            Create polished event pages, manage registrations, and check in
            attendees fast with QR ticketing and real-time analytics.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto rounded-full">
              <Link href="/dashboard/create">
                Create your event <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto rounded-full"
            >
              <Link href="/events">Browse events</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
