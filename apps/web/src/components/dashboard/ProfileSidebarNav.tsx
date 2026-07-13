"use client";

import { ArrowLeft, Shield, Sparkles, Ticket, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    title: "Account",
    items: [
      { label: "Profile", href: "/profile", icon: User, exact: true },
      { label: "Security", href: "/profile/account", icon: Shield },
      { label: "Subscription", href: "/profile/subscription", icon: Sparkles },
    ],
  },
  {
    title: "Activity",
    items: [
      {
        label: "Registered events",
        href: "/profile/registered-events",
        icon: Ticket,
      },
    ],
  },
];

export default function ProfileSidebarNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Profile sections" className="flex h-full flex-col px-2">
      {/* Back to dashboard — top, with arrow */}
      <div className="mb-1 px-1 pt-1">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          Back to dashboard
        </Link>
        <div className="mt-2 h-px bg-slate-100" />
      </div>

      {/* Nav sections */}
      <div className="flex-1 pt-1">
        {SECTIONS.map((section, idx) => (
          <div key={section.title}>
            {idx > 0 && <div className="mx-1 my-2 h-px bg-slate-100" />}

            <p className="mb-1 px-2.5 pt-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              {section.title}
            </p>

            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-normal transition-colors",
                      isActive
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-primary" : "text-slate-400",
                      )}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
