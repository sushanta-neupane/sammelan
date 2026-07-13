"use client";

import {
  CalendarPlus2,
  ChevronRight,
  Heart,
  LayoutDashboard,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const dashboardLinks = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    match: (pathname: string) => pathname === "/dashboard",
  },
  {
    label: "Create Event",
    href: "/dashboard/create",
    icon: CalendarPlus2,
    match: (pathname: string) => pathname.startsWith("/dashboard/create"),
  },
  {
    label: "Wishlist",
    href: "/wishlist",
    icon: Heart,
    match: (pathname: string) => pathname.startsWith("/wishlist"),
  },
  {
    label: "Profile",
    href: "/profile",
    icon: UserRound,
    match: (pathname: string) => pathname.startsWith("/profile"),
  },
];

export default function DashboardSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:block fixed left-0 top-[72px] z-40 w-[88px] h-[calc(100vh-72px)]">
      <div className="group flex h-full w-full flex-col justify-between overflow-hidden border-r border-slate-200/80 bg-white/92 px-3 py-5 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.35)] backdrop-blur supports-[backdrop-filter]:bg-white/80 transition-[width] duration-300 ease-out hover:w-64">
        <div className="space-y-6">
          <div className="px-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              Workspace
            </p>
          </div>

          <nav className="flex flex-col gap-2">
            {dashboardLinks.map((link) => {
              const isActive = link.match(pathname);
              const Icon = link.icon;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex h-14 items-center rounded-2xl px-4 transition-all duration-200",
                    "group/item justify-center hover:bg-slate-100 hover:text-slate-900 group-hover:justify-start",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-[0_16px_30px_-20px_rgba(0,0,0,0.25)] hover:bg-primary/90 hover:text-primary-foreground"
                      : "",
                  )}
                  aria-label={link.label}
                >
                  <Icon
                    size={22}
                    className={cn(
                      "shrink-0 transition-colors duration-200",
                      isActive
                        ? "text-white"
                        : "text-slate-400 group-hover/item:text-slate-700",
                    )}
                  />

                  <div className="ml-0 flex min-w-0 items-center overflow-hidden transition-all duration-300 group-hover:ml-4">
                    <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-200 group-hover:max-w-[10rem] group-hover:opacity-100">
                      {link.label}
                    </span>
                    <ChevronRight
                      size={16}
                      className={cn(
                        "ml-2 shrink-0 opacity-0 transition-all duration-200 group-hover:opacity-100",
                        isActive ? "text-white" : "",
                      )}
                    />
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
          <p className="text-center text-xs font-medium  transition-all duration-200 group-hover:text-left">
            <span className="group-hover:hidden">EMS</span>
            <span className="hidden group-hover:inline">
              Hover rail for quick dashboard navigation.
            </span>
          </p>
        </div>
      </div>
    </aside>
  );
}
