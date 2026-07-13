"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const profileLinks = [
  { name: "Profile", href: "/profile", exact: true },
  { name: "Security", href: "/profile/account" },
  { name: "Subscription", href: "/profile/subscription" },
];

export default function ProfileTabsNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Profile sections"
      className="-mb-px flex items-center gap-1 overflow-x-auto border-b border-border"
    >
      {profileLinks.map((link) => {
        const isActive = link.exact
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors",
              "after:pointer-events-none after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors",
              isActive
                ? "text-foreground after:bg-primary"
                : "text-muted-foreground hover:text-foreground after:bg-transparent",
            )}
          >
            {link.name}
          </Link>
        );
      })}
    </nav>
  );
}
