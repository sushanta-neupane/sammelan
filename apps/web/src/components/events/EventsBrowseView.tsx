"use client";

import {
  CalendarDays,
  ChevronDown,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Tag,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import InfiniteEventGrid, {
  EventGridSkeleton,
} from "@/components/events/InfiniteEventGrid";
import LandingEventCard from "@/components/events/LandingEventCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ApiResponse } from "@/lib/api";
import { type DateRange, matchesDateRange } from "@/lib/event-filters";
import {
  type Coordinates,
  getBrowserCoordinates,
  haversineDistanceKm,
  writeCachedCoordinates,
} from "@/lib/location-utils";
import type { PaginatedData } from "@/lib/types/api.types";
import type { EventType } from "@/lib/types/event.types";
import { cn } from "@/lib/utils";

const NEARBY_MAX_RADIUS_KM = 500;
const NEARBY_PAGE_SIZE = 24;
const SHOWCASE_LIMIT = 10;

type EventsBrowseViewProps = {
  initialFeaturedEvents: EventType[];
  initialFeaturedPage: number;
  initialFeaturedHasMore: boolean;
  initialEvents: EventType[];
  initialPage: number;
  initialHasMore: boolean;
  cardPageSize: number;
};

type LocationMode = "idle" | "exact" | "error";
type Tab = "all" | "featured" | "nearby";
type PriceFilter = "any" | "free" | "paid";
type DistanceFilter = "all" | "lt30" | "lt60" | "lt100" | "lt200";
type TagFilter = "all" | string;

const DATE_LABELS: Record<DateRange, string> = {
  any: "Any date",
  today: "Today",
  "this-week": "This week",
  "this-month": "This month",
};

const PRICE_LABELS: Record<PriceFilter, string> = {
  any: "Any price",
  free: "Free",
  paid: "Paid",
};

const DISTANCE_LABELS: Record<DistanceFilter, string> = {
  all: "All distances",
  lt30: "<30 km",
  lt60: "<60 km",
  lt100: "<100 km",
  lt200: "<200 km",
};

const getDistanceRange = (filter: DistanceFilter) => {
  if (filter === "all")
    return { minRadiusKm: 0, radiusKm: NEARBY_MAX_RADIUS_KM };
  if (filter === "lt30") return { minRadiusKm: 0, radiusKm: 30 };
  if (filter === "lt60") return { minRadiusKm: 0, radiusKm: 60 };
  if (filter === "lt100") return { minRadiusKm: 0, radiusKm: 100 };
  return { minRadiusKm: 0, radiusKm: 200 };
};

const isFreeEvent = (event: EventType) => !event.isPaid || event.price <= 0;

export const matchesPriceFilter = (
  event: EventType,
  filter: PriceFilter,
): boolean => {
  if (filter === "any") return true;
  if (filter === "free") return isFreeEvent(event);
  return !isFreeEvent(event);
};

const COLUMNS =
  "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

const getEventTags = (events: EventType[]) =>
  Array.from(
    new Set(
      events
        .flatMap((event) => event.meta?.tags ?? [])
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ).sort((left, right) => left.localeCompare(right));

const eventMatchesTag = (event: EventType, tagFilter: TagFilter) => {
  if (tagFilter === "all") return true;
  return (event.meta?.tags ?? []).some(
    (tag) => tag.toLowerCase() === tagFilter.toLowerCase(),
  );
};

export default function EventsBrowseView({
  initialFeaturedEvents,
  initialEvents,
  initialPage,
  initialHasMore,
  cardPageSize,
}: EventsBrowseViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim();
  const selectedLocationName = (searchParams.get("location") ?? "").trim();
  const selectedLatitude = Number(searchParams.get("latitude"));
  const selectedLongitude = Number(searchParams.get("longitude"));
  const searchLocationCoordinates = useMemo(
    () =>
      Number.isFinite(selectedLatitude) && Number.isFinite(selectedLongitude)
        ? { latitude: selectedLatitude, longitude: selectedLongitude }
        : null,
    [selectedLatitude, selectedLongitude],
  );
  const [nearbyCoordinates, setNearbyCoordinates] =
    useState<Coordinates | null>(null);
  const [locationMode, setLocationMode] = useState<LocationMode>("idle");
  const [isLocating, setIsLocating] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [dateRange, setDateRange] = useState<DateRange>("any");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("any");
  const [distanceFilter, setDistanceFilter] = useState<DistanceFilter>("all");
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [showFilterSkeleton, setShowFilterSkeleton] = useState(false);
  const hasMountedFilterRef = useRef(false);
  const isSearchActive = searchQuery.length > 0;

  const locationLabel = selectedLocationName
    ? selectedLocationName
    : locationMode === "exact"
      ? "Your location"
      : "My location";

  const distanceRange = useMemo(
    () => getDistanceRange(distanceFilter),
    [distanceFilter],
  );
  const availableTags = useMemo(
    () => getEventTags([...initialFeaturedEvents, ...initialEvents]),
    [initialFeaturedEvents, initialEvents],
  );
  const tagQuery = tagFilter === "all" ? "" : tagFilter;

  const searchEndpoint = useMemo(() => {
    const endpoint = new URL(
      searchLocationCoordinates
        ? "/api/lists/events-nearby"
        : "/api/lists/events",
      "http://localhost",
    );

    if (searchLocationCoordinates) {
      endpoint.searchParams.set(
        "latitude",
        String(searchLocationCoordinates.latitude),
      );
      endpoint.searchParams.set(
        "longitude",
        String(searchLocationCoordinates.longitude),
      );
      endpoint.searchParams.set(
        "minRadiusKm",
        String(distanceRange.minRadiusKm),
      );
      endpoint.searchParams.set("radiusKm", String(distanceRange.radiusKm));
    } else {
      endpoint.searchParams.set("scope", "published");
    }

    if (tagQuery) {
      endpoint.searchParams.set("tag", tagQuery);
    }

    return `${endpoint.pathname}?${endpoint.searchParams.toString()}`;
  }, [distanceRange, searchLocationCoordinates, tagQuery]);

  const exploreEndpoint = tagQuery
    ? `/api/lists/events?scope=published&tag=${encodeURIComponent(tagQuery)}`
    : "/api/lists/events?scope=published";

  useEffect(() => {
    if (!nearbyCoordinates && activeTab === "nearby") {
      setActiveTab("all");
    }
  }, [activeTab, nearbyCoordinates]);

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
  }, [dateRange, priceFilter, distanceFilter, tagFilter]);

  const applyExactLocation = async () => {
    if (isLocating) return;
    setIsLocating(true);

    try {
      const exactCoordinates = await getBrowserCoordinates();
      setNearbyCoordinates(exactCoordinates);
      setLocationMode("exact");
      writeCachedCoordinates(exactCoordinates);
    } catch {
      setNearbyCoordinates(null);
      setLocationMode("error");
      writeCachedCoordinates(null);
    } finally {
      setIsLocating(false);
    }
  };

  const featuredShowcase = useMemo(
    () =>
      initialFeaturedEvents
        .filter(
          (event) =>
            matchesPriceFilter(event, priceFilter) &&
            matchesDateRange(event, dateRange) &&
            eventMatchesTag(event, tagFilter),
        )
        .slice(0, SHOWCASE_LIMIT),
    [initialFeaturedEvents, priceFilter, dateRange, tagFilter],
  );

  return (
    <div className="min-h-screen bg-slate-50/50">
      <section className="pt-24">
        <div className="px-6 pb-2 lg:px-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {isSearchActive ? "Search results" : "Discover events"}
          </h1>
          {isSearchActive ? (
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              Showing matches for &ldquo;{searchQuery}&rdquo;
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {/* Left — tabs */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "featured", label: "Featured" },
                ] as Array<{ id: Tab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                    activeTab === tab.id
                      ? "bg-foreground text-background"
                      : "text-foreground/70 hover:bg-muted",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Right — filters + search */}
            <div className="flex flex-wrap items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
                  disabled={isLocating}
                  aria-label="Filter by location"
                >
                  {isLocating ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                  )}
                  {locationLabel}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem
                    onSelect={() => {
                      void applyExactLocation();
                    }}
                    className="cursor-pointer"
                  >
                    <LocateFixed className="h-4 w-4" />
                    Use my exact location
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      setLocationMode("idle");
                      setNearbyCoordinates(null);
                      writeCachedCoordinates(null);
                      if (activeTab === "nearby") {
                        setActiveTab("all");
                      }
                      router.push("/events");
                    }}
                    className="cursor-pointer"
                  >
                    <MapPin className="h-4 w-4" />
                    Anywhere
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  aria-label="Filter by tag"
                >
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  {tagFilter === "all" ? "All tags" : tagFilter}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="max-h-72 w-48 overflow-y-auto"
                >
                  <DropdownMenuItem
                    onSelect={() => setTagFilter("all")}
                    className="cursor-pointer"
                  >
                    All tags
                  </DropdownMenuItem>
                  {availableTags.map((tag) => (
                    <DropdownMenuItem
                      key={tag}
                      onSelect={() => setTagFilter(tag)}
                      className="cursor-pointer"
                    >
                      {tag}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  aria-label="Filter by distance"
                >
                  <Compass className="h-4 w-4 text-muted-foreground" />
                  {DISTANCE_LABELS[distanceFilter]}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {(Object.keys(DISTANCE_LABELS) as DistanceFilter[]).map(
                    (key) => (
                      <DropdownMenuItem
                        key={key}
                        onSelect={() => setDistanceFilter(key)}
                        className="cursor-pointer"
                      >
                        {DISTANCE_LABELS[key]}
                      </DropdownMenuItem>
                    ),
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  {DATE_LABELS[dateRange]}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {(Object.keys(DATE_LABELS) as DateRange[]).map((key) => (
                    <DropdownMenuItem
                      key={key}
                      onSelect={() => setDateRange(key)}
                      className="cursor-pointer"
                    >
                      {DATE_LABELS[key]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  aria-label="Filter by price"
                >
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  {PRICE_LABELS[priceFilter]}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {(Object.keys(PRICE_LABELS) as PriceFilter[]).map((key) => (
                    <DropdownMenuItem
                      key={key}
                      onSelect={() => setPriceFilter(key)}
                      className="cursor-pointer"
                    >
                      {PRICE_LABELS[key]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <form
                action="/events"
                method="get"
                className="flex h-10 w-full items-center gap-2 rounded-full border border-border bg-white pl-4 pr-1 transition-colors focus-within:border-foreground/40 sm:w-64 lg:w-72"
              >
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  type="text"
                  name="q"
                  defaultValue={searchQuery}
                  placeholder="Search events..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/90"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <div className="px-6 py-8 lg:px-8 lg:py-10">
        {isSearchActive ? (
          <section className="mb-14">
            <InfiniteEventGrid
              initialItems={initialEvents}
              initialPage={initialPage}
              initialHasMore={initialHasMore}
              endpoint={searchEndpoint}
              limit={cardPageSize}
              searchQuery={searchQuery}
              useBackendSearch
              priceFilter={priceFilter}
              dateRange={dateRange}
              tagFilter={tagQuery}
              emptyTitle="No events found"
              emptyDescription="Try a different search term or check back later."
              emptyIcon="search"
              columnsClassName={COLUMNS}
            />
          </section>
        ) : null}

        {!isSearchActive &&
        locationMode === "exact" &&
        (activeTab === "all" || activeTab === "nearby") ? (
          nearbyCoordinates ? (
            <NearbyEventsSection
              coordinates={nearbyCoordinates}
              locationName={locationLabel}
              priceFilter={priceFilter}
              dateRange={dateRange}
              distanceFilter={distanceFilter}
              tagFilter={tagFilter}
              showFilterSkeleton={showFilterSkeleton}
            />
          ) : null
        ) : null}

        {!isSearchActive &&
        (activeTab === "all" || activeTab === "featured") ? (
          <section className="mb-14">
            <div className="mb-6">
              <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">
                Featured Events
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ranked by attendee count, with the most popular events first.
              </p>
            </div>

            {showFilterSkeleton ? (
              <EventGridSkeleton
                count={SHOWCASE_LIMIT}
                columnsClassName={COLUMNS}
              />
            ) : featuredShowcase.length > 0 ? (
              <div className={COLUMNS}>
                {featuredShowcase.map((event) => (
                  <LandingEventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <SectionEmptyState
                title="No featured events found"
                description="Try changing the filters or check back later."
              />
            )}
          </section>
        ) : null}

        {!isSearchActive && activeTab === "all" ? (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">
                Explore Events
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse all currently published events.
              </p>
            </div>

            <InfiniteEventGrid
              initialItems={initialEvents}
              initialPage={initialPage}
              initialHasMore={initialHasMore}
              endpoint={exploreEndpoint}
              limit={cardPageSize}
              searchQuery={searchQuery}
              useBackendSearch
              priceFilter={priceFilter}
              dateRange={dateRange}
              tagFilter={tagQuery}
              emptyTitle="No events found"
              emptyDescription="Try a different search term or check back later."
              emptyIcon="search"
              columnsClassName={COLUMNS}
            />
          </section>
        ) : null}
      </div>
    </div>
  );
}

type NearbyEventsSectionProps = {
  coordinates: Coordinates;
  locationName?: string;
  priceFilter: PriceFilter;
  dateRange: DateRange;
  distanceFilter: DistanceFilter;
  tagFilter: TagFilter;
  showFilterSkeleton: boolean;
};

function NearbyEventsSection({
  coordinates,
  locationName,
  priceFilter,
  dateRange,
  distanceFilter,
  tagFilter,
  showFilterSkeleton,
}: NearbyEventsSectionProps) {
  const [events, setEvents] = useState<EventType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(SHOWCASE_LIMIT);

  const coordsKey = `${coordinates.latitude.toFixed(4)},${coordinates.longitude.toFixed(4)}`;
  const distanceRange = useMemo(
    () => getDistanceRange(distanceFilter),
    [distanceFilter],
  );

  const fetchNearby = useCallback(
    async (signal: AbortSignal) => {
      setIsLoading(true);
      setError(null);

      try {
        const allEvents: EventType[] = [];
        let nextPage = 1;
        let hasMore = true;

        while (hasMore) {
          const params = new URLSearchParams({
            latitude: String(coordinates.latitude),
            longitude: String(coordinates.longitude),
            minRadiusKm: String(distanceRange.minRadiusKm),
            radiusKm: String(distanceRange.radiusKm),
            page: String(nextPage),
            limit: String(NEARBY_PAGE_SIZE),
          });
          if (tagFilter !== "all") {
            params.set("tag", tagFilter);
          }

          const response = await fetch(
            `/api/lists/events-nearby?${params.toString()}`,
            { cache: "no-store", signal },
          );
          const payload = (await response.json()) as ApiResponse<
            PaginatedData<EventType>
          >;

          if (!response.ok || !payload.success || !payload.data) {
            throw new Error(payload.message || "Failed to load nearby events.");
          }

          allEvents.push(...payload.data.items);
          hasMore = payload.data.hasMore;
          nextPage = payload.data.page + 1;
        }

        setEvents(allEvents);
      } catch (fetchError) {
        if (
          fetchError instanceof DOMException &&
          fetchError.name === "AbortError"
        ) {
          return;
        }
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to load nearby events.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      coordinates.latitude,
      coordinates.longitude,
      distanceRange.minRadiusKm,
      distanceRange.radiusKm,
      tagFilter,
    ],
  );

  useEffect(() => {
    const controller = new AbortController();
    setVisibleCount(SHOWCASE_LIMIT);
    fetchNearby(controller.signal);
    return () => controller.abort();
  }, [fetchNearby]);

  useEffect(() => {
    setVisibleCount(SHOWCASE_LIMIT);
  }, []);

  const nearestEvents = useMemo(() => {
    const withDistance = events
      .filter(
        (event) =>
          matchesPriceFilter(event, priceFilter) &&
          matchesDateRange(event, dateRange) &&
          eventMatchesTag(event, tagFilter),
      )
      .map((event) => {
        const lat = event.meta?.latitude;
        const lng = event.meta?.longitude;
        if (typeof lat !== "number" || typeof lng !== "number") {
          return null;
        }
        return {
          event,
          distanceKm: haversineDistanceKm(coordinates, {
            latitude: lat,
            longitude: lng,
          }),
        };
      })
      .filter(
        (entry): entry is { event: EventType; distanceKm: number } =>
          entry !== null,
      );

    const filteredByDistance = withDistance.filter(
      (entry) =>
        entry.distanceKm > distanceRange.minRadiusKm &&
        entry.distanceKm <= distanceRange.radiusKm,
    );

    return filteredByDistance.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [events, coordinates, priceFilter, dateRange, distanceRange, tagFilter]);
  const visibleNearestEvents = nearestEvents.slice(0, visibleCount);
  const hasMoreVisibleEvents = visibleCount < nearestEvents.length;

  return (
    <section className="mb-14">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">
            Events Near {locationName || "You"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {locationName ? `Around ${locationName}.` : "Closest to you first."}
          </p>
        </div>
        {nearestEvents.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {distanceFilter === "all"
              ? "Sorted by distance"
              : `Within ${distanceRange.radiusKm} km`}
          </p>
        ) : null}
      </div>

      {isLoading || showFilterSkeleton ? (
        <EventGridSkeleton count={SHOWCASE_LIMIT} columnsClassName={COLUMNS} />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : nearestEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-card px-6 py-14 text-center shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Compass className="h-5 w-5" />
          </div>
          <p className="font-display text-base font-bold text-foreground">
            No nearby events found
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a wider area or switch to your exact location.
          </p>
        </div>
      ) : (
        <>
          <div className={COLUMNS}>
            {visibleNearestEvents.map(({ event, distanceKm }) => (
              <div key={`${coordsKey}-${event.id}`} className="relative">
                <LandingEventCard event={event} />
                <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-medium text-white shadow">
                  {distanceKm < 1
                    ? `${Math.round(distanceKm * 1000)} m`
                    : `${distanceKm.toFixed(1)} km`}
                </span>
              </div>
            ))}
          </div>

          {hasMoreVisibleEvents ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((current) => current + SHOWCASE_LIMIT)
                }
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-white px-6 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted"
              >
                Load more
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

function _NearbyEventsSkeletonSection() {
  return (
    <section className="mb-14">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">
            Events Near You
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Closest to you first.
          </p>
        </div>
      </div>
      <EventGridSkeleton count={SHOWCASE_LIMIT} columnsClassName={COLUMNS} />
    </section>
  );
}

function SectionEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-card px-6 py-14 text-center shadow-sm">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Compass className="h-5 w-5" />
      </div>
      <p className="font-display text-base font-bold text-foreground">
        {title}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
