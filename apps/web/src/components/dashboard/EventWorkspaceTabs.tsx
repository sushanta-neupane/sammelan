"use client";

import {
  AlertTriangle,
  BarChart3,
  CalendarCheck2,
  CreditCard,
  Layers,
  LayoutDashboard,
  type LucideIcon,
  MessageSquare,
  Pencil,
  ScanLine,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CollaboratorPermissions } from "@/lib/types/collaborator.types";
import { cn } from "@/lib/utils";

type EventWorkspaceTabsProps = {
  eventId: string;
  isOwner: boolean;
  permissions?: CollaboratorPermissions;
  /** "sidebar" = vertical list (desktop); "tabs" = horizontal scrollable (mobile) */
  variant?: "sidebar" | "tabs";
  eventTitle?: string;
  /** Online events don't have sub-events or in-person check-in. */
  isOnline?: boolean;
};

type WorkspaceTab = {
  label: string;
  href: string;
  icon: LucideIcon;
  hidden?: boolean;
  danger?: boolean;
};

export default function EventWorkspaceTabs({
  eventId,
  isOwner,
  permissions,
  variant = "tabs",
  eventTitle,
  isOnline = false,
}: EventWorkspaceTabsProps) {
  const pathname = usePathname();

  const tabs: WorkspaceTab[] = [
    {
      label: "Overview",
      href: `/events/${eventId}/manage`,
      icon: LayoutDashboard,
    },
    {
      label: "Edit",
      href: `/events/${eventId}/edit`,
      icon: Pencil,
      hidden: !(permissions?.canEditEvent ?? true),
    },
    {
      label: "Sub-events",
      href: `/events/${eventId}/sub-events`,
      icon: Layers,
      hidden: isOnline || !(permissions?.canEditEvent ?? true),
    },
    {
      label: "Questions",
      href: `/events/${eventId}/questions`,
      icon: MessageSquare,
      hidden: !(permissions?.canEditEvent ?? true),
    },
    {
      label: "Attendees",
      href: `/events/${eventId}/attendee`,
      icon: Users,
      hidden: !(permissions?.canViewRegistrations ?? true),
    },
    {
      label: "Payments",
      href: `/events/${eventId}/payments`,
      icon: CreditCard,
      hidden: !(permissions?.canManageRegistrations ?? true),
    },
    {
      label: "Reports",
      href: `/events/${eventId}/reports`,
      icon: BarChart3,
      hidden: !(permissions?.canViewRegistrations ?? true),
    },
    {
      label: "Collaborators",
      href: `/events/${eventId}/collaborator`,
      icon: UserPlus,
      hidden: !(permissions?.canManageCollaborators ?? true),
    },
    {
      label: "Check-in",
      href: `/events/${eventId}/checkin`,
      icon: ScanLine,
      hidden: isOnline || !(permissions?.canCheckIn ?? true),
    },
    {
      label: "Danger",
      href: `/events/${eventId}/danger`,
      icon: AlertTriangle,
      hidden: !isOwner,
      danger: true,
    },
  ].filter((tab) => !tab.hidden);

  /* ── Vertical sidebar (desktop) ─────────────────────────── */
  if (variant === "sidebar") {
    const mainTabs = tabs.filter((t) => !t.danger);
    const dangerTabs = tabs.filter((t) => t.danger);

    return (
      <nav aria-label="Event sections" className="flex flex-col">
        {/* Event title chip */}
        {eventTitle && (
          <div className="mb-3 px-3">
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
              <CalendarCheck2 className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate text-xs font-semibold text-slate-700">
                {eventTitle}
              </span>
            </div>
          </div>
        )}

        {/* Main nav items */}
        <div className="flex flex-col gap-0.5 px-1">
          {mainTabs.map((tab) => {
            const isActive =
              pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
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
                {tab.label}
              </Link>
            );
          })}
        </div>

        {/* Danger section separated by a thin rule */}
        {dangerTabs.length > 0 && (
          <>
            <div className="mx-3 my-2 h-px bg-slate-100" />
            <div className="flex flex-col gap-0.5 px-1">
              {dangerTabs.map((tab) => {
                const isActive =
                  pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                const Icon = tab.icon;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-normal transition-colors",
                      isActive
                        ? "bg-destructive/10 font-medium text-destructive"
                        : "text-slate-400 hover:bg-red-50 hover:text-destructive",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-destructive" : "text-slate-300",
                      )}
                    />
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </nav>
    );
  }

  /* ── Horizontal scrollable tabs (mobile) ────────────────── */
  return (
    <nav
      aria-label="Event sections"
      className="flex items-center gap-0.5 overflow-x-auto pb-1"
    >
      {tabs.map((tab) => {
        const isActive =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-muted text-foreground"
                : tab.danger
                  ? "text-muted-foreground hover:bg-red-50 hover:text-destructive"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
