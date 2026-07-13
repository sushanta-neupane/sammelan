"use client";

import {
  CalendarPlus2,
  Compass,
  Heart,
  LayoutDashboard,
  Settings,
  Shield,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useCallback } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SheetClose } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type SidebarContentProps = {
  collapsible?: boolean;
  mobile?: boolean;
  onLinkClick?: () => void;
  role?: string;
};

type SidebarItem = {
  label: string;
  href?: string;
  icon?: React.ElementType | null;
  children?: SidebarItem[];
  requiresRole?: string;
};

type SidebarSection = {
  items: SidebarItem[];
};

const SIDEBAR_DATA: SidebarSection[] = [
  {
    items: [
      { label: "Discover events", href: "/events", icon: Compass },
      { label: "My tickets", href: "/profile/registered-events", icon: Ticket },
      { label: "Wishlist", href: "/wishlist", icon: Heart },
    ],
  },
  {
    items: [
      { label: "My events", href: "/dashboard", icon: LayoutDashboard },
      { label: "Create event", href: "/dashboard/create", icon: CalendarPlus2 },
    ],
  },
  {
    items: [
      {
        label: "Admin portal",
        href: "/admin",
        icon: Shield,
        requiresRole: "admin",
      },
    ],
  },
];

const BOTTOM_SIDEBAR_DATA: SidebarItem[] = [
  { label: "Settings", href: "/profile/account", icon: Settings },
];

const collectHrefs = (items: SidebarItem[]): string[] =>
  items.flatMap((item) => [
    ...(item.href ? [item.href] : []),
    ...(item.children ? collectHrefs(item.children) : []),
  ]);

const ALL_HREFS = [
  ...SIDEBAR_DATA.flatMap((section) => collectHrefs(section.items)),
  ...collectHrefs(BOTTOM_SIDEBAR_DATA),
];

const EXACT_MATCH_HREFS = new Set(
  ALL_HREFS.filter((href) =>
    ALL_HREFS.some((other) => other !== href && other.startsWith(`${href}/`)),
  ),
);

const SidebarContent = ({
  collapsible = false,
  mobile = false,
  onLinkClick,
  role,
}: SidebarContentProps) => {
  const path = usePathname();

  const visibleSections = SIDEBAR_DATA.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.requiresRole || item.requiresRole === role,
    ),
  })).filter((section) => section.items.length > 0);

  const isPathActive = useCallback(
    (href?: string) => {
      if (!href) return false;
      if (href === "/") return path === "/";
      if (EXACT_MATCH_HREFS.has(href)) return path === href;
      return path === href || path.startsWith(`${href}/`);
    },
    [path],
  );

  /**
   * Icon centering math (collapsible mode):
   *
   * Sidebar collapsed = 88px  |  container px-3 = 12px each side
   * Button inner width = 88 - 24 = 64px
   *
   * pl-6 (24px) + 8px (half of 16px icon) + 12px (container) = 44px = 88 ÷ 2 ✓
   *
   * Expanded = 256px: same pl-6 keeps icon at 44px from sidebar edge — icon NEVER moves.
   * Only the text (max-w-0 → max-w-44) slides in to the right.
   */
  const itemBase = (isActive: boolean) =>
    cn(
      "flex h-10 w-full items-center gap-3 rounded-lg transition-colors",
      "text-sm font-normal text-slate-700",
      "hover:bg-slate-100 ",
      isActive &&
        "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
    );

  const iconCls = (isActive: boolean) =>
    cn("h-4 w-4 shrink-0 transition-colors", isActive ? "text-primary" : "");

  // In collapsible mode, text slides in on sidebar hover. gap-3 (12px) gives comfortable
  // breathing room between the stationary icon and the sliding-in label.
  const textCls = (collapsibleMode: boolean) =>
    cn(
      "truncate leading-none",
      collapsibleMode &&
        "max-w-0 overflow-hidden opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-44 group-hover/sidebar:opacity-100 group-focus-within/sidebar:max-w-44 group-focus-within/sidebar:opacity-100",
    );

  const renderLink = (item: SidebarItem, extraCls?: string) => {
    const Icon = item.icon;
    const isActive = isPathActive(item.href);

    const link = (
      <Link
        href={item.href ?? "#"}
        onClick={onLinkClick}
        aria-current={isActive ? "page" : undefined}
        title={collapsible ? item.label : undefined}
        className={cn(
          itemBase(isActive),
          // pl-6 pins icon center at 44px regardless of sidebar width (collapsed or expanded)
          collapsible ? "pl-6 pr-3" : "px-3",
          extraCls,
        )}
      >
        {Icon ? <Icon className={iconCls(isActive)} /> : null}
        <span className={textCls(collapsible)}>{item.label}</span>
      </Link>
    );

    if (!mobile) return link;
    return <SheetClose asChild>{link}</SheetClose>;
  };

  return (
    <aside
      className={cn("flex h-full flex-col", collapsible ? "px-3 py-5" : "p-4")}
    >
      <ScrollArea hideScrollbar className="h-full">
        <div className="flex flex-col gap-0">
          {visibleSections.map((section, index) => (
            <React.Fragment key={index}>
              {/* 1px hairline — always present, zero layout shift */}
              {index > 0 && <div className="my-2.5 h-px bg-slate-100" />}

              <div className="flex flex-col gap-1">
                {section.items.map((item) => {
                  const hasChildren =
                    Array.isArray(item.children) && item.children.length > 0;
                  const activeChild = hasChildren
                    ? item.children?.find((child) => isPathActive(child.href))
                    : null;
                  const isActive =
                    isPathActive(item.href) || Boolean(activeChild);
                  const Icon = item.icon;

                  if (hasChildren) {
                    return (
                      <Accordion
                        key={item.label}
                        type="single"
                        collapsible
                        defaultValue={isActive ? item.label : undefined}
                      >
                        <AccordionItem value={item.label} className="border-0">
                          <AccordionTrigger
                            className={cn(
                              itemBase(isActive),
                              "hover:no-underline [&>svg]:ml-auto [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0 [&>svg]:text-slate-400",
                              collapsible
                                ? "pl-6 pr-3 [&>svg]:opacity-0 [&>svg]:transition-opacity [&>svg]:duration-200 group-hover/sidebar:[&>svg]:opacity-100 group-focus-within/sidebar:[&>svg]:opacity-100"
                                : "px-3",
                            )}
                          >
                            {Icon ? (
                              <Icon className={iconCls(isActive)} />
                            ) : null}
                            <span className={textCls(collapsible)}>
                              {item.label}
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1">
                            <div className="flex flex-col gap-1">
                              {item.children?.map((child) => (
                                <React.Fragment key={child.label}>
                                  {renderLink(
                                    child,
                                    collapsible ? "pl-10" : "pl-9",
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    );
                  }

                  return (
                    <React.Fragment key={item.label}>
                      {renderLink(item)}
                    </React.Fragment>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </div>
      </ScrollArea>

      {/* Bottom — settings */}
      <div className="mt-2 border-t border-slate-100 pt-2">
        {BOTTOM_SIDEBAR_DATA.map((item) => (
          <React.Fragment key={item.label}>{renderLink(item)}</React.Fragment>
        ))}
      </div>
    </aside>
  );
};

export default SidebarContent;
