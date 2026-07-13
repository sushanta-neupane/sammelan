"use client";

import {
  CalendarPlus,
  Heart,
  Inbox,
  Loader2,
  SearchX,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import LandingEventCard from "@/components/events/LandingEventCard";
import { Button } from "@/components/ui/button";
import type { ApiResponse } from "@/lib/api";
import { type DateRange, matchesDateRange } from "@/lib/event-filters";
import type { PaginatedData } from "@/lib/types/api.types";
import type { EventType } from "@/lib/types/event.types";

type EmptyIcon = "calendar-plus" | "ticket" | "inbox" | "heart" | "search";

const EMPTY_ICONS = {
  "calendar-plus": CalendarPlus,
  ticket: Ticket,
  inbox: Inbox,
  heart: Heart,
  search: SearchX,
};

export type InfiniteEventGridPriceFilter = "any" | "free" | "paid";

type InfiniteEventGridProps = {
  initialItems: EventType[];
  initialPage: number;
  initialHasMore: boolean;
  endpoint: string;
  limit: number;
  searchQuery?: string;
  hrefPrefix?: string;
  hrefSuffix?: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon?: EmptyIcon;
  emptyCta?: { href: string; label: string };
  columnsClassName?: string;
  useBackendSearch?: boolean;
  hideInterestedButton?: boolean;
  priceFilter?: InfiniteEventGridPriceFilter;
  dateRange?: DateRange;
  tagFilter?: string;
};

export function EventGridSkeleton({
  count,
  columnsClassName = "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
}: {
  count: number;
  columnsClassName?: string;
}) {
  return (
    <div className={columnsClassName} role="status" aria-label="Loading events">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={`skeleton-${index + 1}`}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="h-48 animate-pulse bg-slate-200" />
          <div className="space-y-3 p-4">
            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-8 w-20 animate-pulse rounded-full bg-slate-200" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function InfiniteEventGrid({
  initialItems,
  initialPage,
  initialHasMore,
  endpoint,
  limit,
  searchQuery = "",
  hrefPrefix,
  hrefSuffix,
  emptyTitle,
  emptyDescription,
  emptyIcon = "inbox",
  emptyCta,
  columnsClassName = "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
  useBackendSearch = false,
  hideInterestedButton = false,
  priceFilter = "any",
  dateRange = "any",
  tagFilter = "",
}: InfiniteEventGridProps) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);
  const [showSearchSkeleton, setShowSearchSkeleton] = useState(false);
  const [showFilterSkeleton, setShowFilterSkeleton] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSearchKeyRef = useRef(`${endpoint}::${searchQuery.trim()}`);
  const hasCompletedSearchFetchRef = useRef(false);
  const hasMountedFilterRef = useRef(false);

  useEffect(() => {
    setItems(initialItems);
    setPage(initialPage);
    setHasMore(initialHasMore);
    setError(null);
  }, [initialHasMore, initialItems, initialPage]);

  useEffect(() => {
    if (!useBackendSearch) {
      return;
    }

    const controller = new AbortController();
    const nextSearchKey = `${endpoint}::${searchQuery.trim()}`;
    const shouldShowSkeleton =
      !hasCompletedSearchFetchRef.current ||
      lastSearchKeyRef.current !== nextSearchKey;
    lastSearchKeyRef.current = nextSearchKey;

    const runSearch = async () => {
      setIsLoading(true);
      setError(null);
      if (shouldShowSkeleton) {
        setShowSearchSkeleton(true);
      }

      try {
        const url = new URL(endpoint, window.location.origin);
        const endpointUrl = new URL(endpoint, window.location.origin);
        endpointUrl.searchParams.forEach((value, key) => {
          url.searchParams.set(key, value);
        });
        url.searchParams.set("page", "1");
        url.searchParams.set("limit", String(limit));
        if (searchQuery.trim()) {
          url.searchParams.set("q", searchQuery.trim());
        }

        const response = await fetch(url.toString(), {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = (await response.json()) as ApiResponse<
          PaginatedData<EventType>
        >;

        if (!response.ok || !payload.success || !payload.data) {
          throw new Error(payload.message || "Failed to load events.");
        }

        setItems(payload.data.items);
        setPage(payload.data.page);
        setHasMore(payload.data.hasMore);
        hasCompletedSearchFetchRef.current = true;
      } catch (fetchError: unknown) {
        if (
          fetchError instanceof DOMException &&
          fetchError.name === "AbortError"
        ) {
          return;
        }

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to load events.",
        );
      } finally {
        setShowSearchSkeleton(false);
        setIsLoading(false);
      }
    };

    runSearch();

    return () => controller.abort();
  }, [endpoint, limit, searchQuery, useBackendSearch]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: this skeleton should flash when any filter value changes.
  useEffect(() => {
    if (!hasMountedFilterRef.current) {
      hasMountedFilterRef.current = true;
      return;
    }

    setShowFilterSkeleton(true);
    const timeout = window.setTimeout(() => {
      setShowFilterSkeleton(false);
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [dateRange, priceFilter, tagFilter]);

  const loadMore = async () => {
    if (isLoading || !hasMore) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const nextPage = page + 1;
      const url = new URL(endpoint, window.location.origin);
      const endpointUrl = new URL(endpoint, window.location.origin);
      endpointUrl.searchParams.forEach((value, key) => {
        url.searchParams.set(key, value);
      });
      url.searchParams.set("page", String(nextPage));
      url.searchParams.set("limit", String(limit));
      if (useBackendSearch && searchQuery.trim()) {
        url.searchParams.set("q", searchQuery.trim());
      }

      const response = await fetch(url.toString(), {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response.json()) as ApiResponse<
        PaginatedData<EventType>
      >;

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.message || "Failed to load more events.");
      }

      const pageData = payload.data;

      setItems((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        const nextItems = pageData.items.filter(
          (item) => !existingIds.has(item.id),
        );
        return [...current, ...nextItems];
      });
      setPage(pageData.page);
      setHasMore(pageData.hasMore);
    } catch (fetchError: unknown) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Failed to load more events.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems = items.filter((event) => {
    if (priceFilter !== "any") {
      const isFree = !event.isPaid || event.price <= 0;
      const matchesPrice = priceFilter === "free" ? isFree : !isFree;
      if (!matchesPrice) return false;
    }
    if (tagFilter.trim()) {
      const tags = event.meta?.tags ?? [];
      const matchesTag = tags.some(
        (tag) => tag.toLowerCase() === tagFilter.trim().toLowerCase(),
      );
      if (!matchesTag) return false;
    }
    return matchesDateRange(event, dateRange);
  });

  if (showSearchSkeleton || showFilterSkeleton) {
    return (
      <div className="space-y-6">
        <EventGridSkeleton count={limit} columnsClassName={columnsClassName} />
      </div>
    );
  }

  if (isLoading && filteredItems.length === 0) {
    return (
      <EventGridSkeleton count={limit} columnsClassName={columnsClassName} />
    );
  }

  if (filteredItems.length === 0) {
    const isSearching = searchQuery.trim().length > 0;
    const Icon = EMPTY_ICONS[emptyIcon];

    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-card px-6 py-16 text-center shadow-sm">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <p className="font-display text-lg font-bold text-foreground">
          {isSearching ? "No events match this search" : emptyTitle}
        </p>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {isSearching
            ? "Try searching by event name, tags, platform, or location."
            : emptyDescription}
        </p>
        {!isSearching && emptyCta ? (
          <Button asChild className="mt-6 rounded-full">
            <Link href={emptyCta.href}>{emptyCta.label}</Link>
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={columnsClassName}>
        {filteredItems.map((event) => (
          <LandingEventCard
            key={event.id}
            event={event}
            hideInterestedButton={hideInterestedButton}
            href={
              hrefPrefix
                ? `${hrefPrefix}${event.id}${hrefSuffix ?? ""}`
                : undefined
            }
          />
        ))}
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="flex min-h-12 items-center justify-center">
        {isLoading ? (
          <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading more events...
          </span>
        ) : hasMore ? (
          <Button type="button" variant="outline" onClick={loadMore}>
            View more
          </Button>
        ) : (
          <span className="text-sm text-slate-400">
            You’ve reached the end.
          </span>
        )}
      </div>
    </div>
  );
}
