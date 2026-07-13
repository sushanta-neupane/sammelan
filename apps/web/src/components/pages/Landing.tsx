"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  BarChart3,
  Layout,
  type LucideIcon,
  MousePointer2,
  Plug,
  Search,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import MarketingNavbar from "@/components/common/MarketingNavbar";
import LandingEventCard from "@/components/events/LandingEventCard";
import { Logo } from "@/components/Logo";
import type { UserType } from "@/lib/types/auth.types";
import type { EventType } from "@/lib/types/event.types";

const FLOATING_CARDS = [
  {
    src: "https://images.unsplash.com/photo-1692592549974-5085710ef620?w=600&auto=format&fit=crop&q=80",
    alt: "Concert crowd cheering in front of a lit stage",
    tooltip: "Concert",
    side: "left" as const,
    position: "-left-8 top-2 xl:-left-16",
    rotate: "-rotate-[6deg]",
    delay: 0.2,
  },
  {
    src: "https://images.unsplash.com/photo-1567593810070-7a3d471af022?w=600&auto=format&fit=crop&q=80",
    alt: "Colorful festival celebration",
    tooltip: "Mela",
    side: "left" as const,
    position: "left-12 -bottom-6 xl:left-6",
    rotate: "rotate-[5deg]",
    delay: 0.35,
  },
  {
    src: "https://images.unsplash.com/photo-1762968274962-20c12e6e8ecd?w=600&auto=format&fit=crop&q=80",
    alt: "Speaker presenting on stage to a conference audience",
    tooltip: "Conference",
    side: "right" as const,
    position: "-right-8 top-2 xl:-right-16",
    rotate: "rotate-[6deg]",
    delay: 0.25,
  },
  {
    src: "https://images.unsplash.com/photo-1544928147-79a2dbc1f389?w=600&auto=format&fit=crop&q=80",
    alt: "Hands-on workshop with people learning together",
    tooltip: "Workshop",
    side: "right" as const,
    position: "right-12 -bottom-6 xl:right-6",
    rotate: "-rotate-[5deg]",
    delay: 0.4,
  },
];

type FloatingCardData = (typeof FLOATING_CARDS)[number];

function FloatingCard({ card }: { card: FloatingCardData }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const [isHovered, setIsHovered] = useState(false);

  const rotateX = useSpring(useTransform(y, [-80, 80], [10, -10]), {
    stiffness: 220,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(x, [-80, 80], [-10, 10]), {
    stiffness: 220,
    damping: 18,
  });
  const translateX = useSpring(useTransform(x, [-80, 80], [-6, 6]), {
    stiffness: 220,
    damping: 22,
  });
  const translateY = useSpring(useTransform(y, [-80, 80], [-6, 6]), {
    stiffness: 220,
    damping: 22,
  });

  // Tight spring so the custom cursor tracks the mouse closely, with a hint of ease
  const cursorXSpring = useSpring(cursorX, {
    stiffness: 600,
    damping: 32,
    mass: 0.3,
  });
  const cursorYSpring = useSpring(cursorY, {
    stiffness: 600,
    damping: 32,
    mass: 0.3,
  });

  const updateFromEvent = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    cursorX.set(localX);
    cursorY.set(localY);
    x.set(localX - rect.width / 2);
    y.set(localY - rect.height / 2);
  };

  const handleMouseEnter = (event: React.MouseEvent<HTMLDivElement>) => {
    // Snap cursor to entry position without spring lag
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      cursorX.jump(event.clientX - rect.left);
      cursorY.jump(event.clientY - rect.top);
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={wrapperRef}
      className={`group pointer-events-auto absolute w-52 cursor-none xl:w-56 ${card.position}`}
      initial={{
        opacity: 0,
        scale: 0.7,
        x: card.side === "left" ? -30 : 30,
        y: -10,
      }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 240,
        damping: 22,
        delay: card.delay,
      }}
      style={{ x: translateX, y: translateY }}
      onMouseEnter={handleMouseEnter}
      onMouseMove={updateFromEvent}
      onMouseLeave={handleMouseLeave}
    >
      <div className={card.rotate} style={{ perspective: 1200 }}>
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative overflow-hidden rounded-2xl bg-white shadow-xl shadow-foreground/15 ring-1 ring-border transition-shadow duration-300 group-hover:shadow-2xl group-hover:shadow-foreground/25 group-hover:ring-foreground/20"
        >
          <Image
            src={card.src}
            alt={card.alt}
            width={480}
            height={480}
            className="h-64 w-full object-cover xl:h-72"
          />
        </motion.div>
      </div>

      {/* Custom cursor + minimal tooltip — sibling of the tilted card so it tracks the real mouse position */}
      <motion.div
        className="pointer-events-none absolute left-0 top-0 z-30"
        style={{ x: cursorXSpring, y: cursorYSpring }}
        animate={{
          opacity: isHovered ? 1 : 0,
          scale: isHovered ? 1 : 0.6,
        }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      >
        {/* Tip sits at the mouse position; arrow body extends down-right */}
        <div className="relative">
          {/* Soft halo around the click point */}
          <span
            className="absolute -left-3 -top-3 block h-9 w-9 rounded-full bg-white/75 ring-1 ring-white/50 backdrop-blur-sm"
            style={{ boxShadow: "0 0 20px rgba(96, 165, 250, 0.45)" }}
          />
          {/* Blue arrow cursor */}
          <MousePointer2
            className="relative h-5 w-5 fill-blue-500 text-white drop-shadow-[0_2px_6px_rgba(59,130,246,0.45)]"
            strokeWidth={1.5}
          />
          {/* Minimal tooltip pill above the cursor */}
          <div className="absolute -top-9 left-3 whitespace-nowrap rounded-full bg-foreground px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-background shadow-xl shadow-foreground/30">
            {card.tooltip}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const rotatingWords = [
  "events.",
  "experiences.",
  "communities.",
  "connections.",
];

type Feature = {
  title: string;
  description: string;
  image: string;
  icon: LucideIcon;
};

const features: Feature[] = [
  {
    title: "Pages in minutes",
    description:
      "Beautiful registration pages that make your event shine — no design skills needed.",
    image:
      "https://images.unsplash.com/photo-1559223607-a43c990c692c?w=900&auto=format&fit=crop&q=75",
    icon: Layout,
  },
  {
    title: "Understand everything",
    description:
      "Live dashboards that show where attendees come from, drop off, and convert.",
    image:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900&auto=format&fit=crop&q=75",
    icon: BarChart3,
  },
  {
    title: "Integrate with everything",
    description:
      "Connect Zoom, HubSpot, Mailchimp, and 20+ tools in a few clicks.",
    image:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&auto=format&fit=crop&q=75",
    icon: Plug,
  },
  {
    title: "One hub for everyone",
    description:
      "Manage, message, and track every attendee from a single beautiful dashboard.",
    image:
      "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=900&auto=format&fit=crop&q=75",
    icon: Users,
  },
];

const Landing = ({
  isAuthenticated = false,
  user,
  popularEvents = [],
}: {
  isAuthenticated?: boolean;
  user?: UserType["user"];
  popularEvents?: EventType[];
}) => {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % rotatingWords.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50/50">
      <MarketingNavbar isAuthenticated={isAuthenticated} user={user} />

      {/* Hero */}
      <section className="relative overflow-hidden pt-40 pb-28 lg:pt-48 lg:pb-40">
        {/* Subtle background tint */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          {/* Decorative floating cards */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block">
            {FLOATING_CARDS.map((card) => (
              <FloatingCard key={card.alt} card={card} />
            ))}
          </div>

          <motion.div
            className="relative z-10 mx-auto max-w-2xl text-center"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className="mb-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Plan, promote, and run
              <br />
              events that spark{" "}
              <span className="relative block" style={{ minWidth: "7ch" }}>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={rotatingWords[wordIndex]}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.35 }}
                    className="inline-block text-primary"
                  >
                    {rotatingWords[wordIndex]}
                  </motion.span>
                </AnimatePresence>
                <span
                  className="invisible block h-0 overflow-hidden"
                  aria-hidden
                >
                  communities.
                </span>
              </span>
            </h1>
            <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-muted-foreground">
              From campus meetups to large conferences, create polished event
              pages, manage registrations, and keep every attendee detail in one
              place.
            </p>

            {/* Search bar */}
            <form
              action="/events"
              method="get"
              className="mx-auto flex h-14 max-w-xl items-center gap-2 rounded-full border border-border bg-white pl-5 pr-1.5 shadow-lg shadow-foreground/5 transition-colors focus-within:border-foreground/40"
            >
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                type="text"
                name="q"
                placeholder="Search events..."
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <span className="h-6 w-px bg-border" aria-hidden />
              <input
                type="text"
                name="location"
                placeholder="Anywhere"
                className="w-24 min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:w-28"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/90"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Popular events */}
      <section className="py-12 lg:py-16 pb-20 lg:pb-28">
        <div className="px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-3xl">
                Popular events on Sammelan.
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Hand-picked events happening near you.
              </p>
            </div>
            <Link
              href="/events"
              className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline sm:inline-flex"
            >
              See all events →
            </Link>
          </div>
          {popularEvents.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 ">
              {popularEvents.map((event, i) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                >
                  <LandingEventCard event={event} />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-card px-6 py-16 text-center shadow-sm">
              <p className="text-xl font-medium text-foreground/70">
                No popular events yet
              </p>
              <p className="mt-2 text-muted-foreground">
                Published events will appear here as soon as they are available.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-card py-20 lg:py-28">
        <div className="px-6 lg:px-8">
          <motion.div
            className="mx-auto mb-14 max-w-2xl text-center"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="mb-4 font-display text-3xl font-bold tracking-[-0.02em] text-foreground sm:text-4xl">
              Everything you need to run amazing events
            </h2>
            <p className="text-lg text-muted-foreground">
              From page creation to post-event analytics, eventspark has you
              covered.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="group overflow-hidden rounded-3xl border border-border bg-background transition-shadow hover:shadow-lg"
                >
                  <div className="relative aspect-4/3 overflow-hidden bg-muted">
                    <Image
                      src={feature.image}
                      alt={feature.title}
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-background/95 text-primary shadow-sm backdrop-blur-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="mb-2 font-display text-lg font-bold tracking-[-0.01em] text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Social proof — temporarily disabled
      <section className="py-20 lg:py-28">
        Testimonials section removed for now.
      </section>
      */}

      {/* Footer */}
      <footer className="border-t border-border px-6 py-12 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <Logo size="md" />
          <p className="text-sm text-muted-foreground">
            © 2026 eventspark. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
