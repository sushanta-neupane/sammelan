"use client";

import { motion } from "framer-motion";
import {
  CalendarPlus,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type PlaceResult, searchPlaces } from "@/lib/location-utils";
import type { CachedUserProfile } from "@/lib/profile-cache";
import { useSyncedUserProfile } from "@/lib/profile-cache";

export default function MarketingNavbar({
  isAuthenticated = false,
  user,
}: {
  isAuthenticated?: boolean;
  user?: CachedUserProfile | null;
}) {
  const syncedUser = useSyncedUserProfile(user);
  const initial = (
    syncedUser?.name?.trim()?.charAt(0) ||
    syncedUser?.email?.trim()?.charAt(0) ||
    "U"
  ).toUpperCase();
  const displayName = useMemo(
    () => syncedUser?.name?.trim() || "Profile",
    [syncedUser],
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<PlaceResult[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<PlaceResult | null>(
    null,
  );
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isLocationSuggestionsOpen, setIsLocationSuggestionsOpen] =
    useState(false);
  const logoutFormRef = useRef<HTMLFormElement | null>(null);
  const latestLocationSearchRef = useRef(0);

  useEffect(() => {
    const trimmed = locationQuery.trim();

    if (!trimmed || selectedLocation?.label === locationQuery) {
      setLocationResults([]);
      setIsSearchingLocation(false);
      return;
    }

    const searchId = latestLocationSearchRef.current + 1;
    latestLocationSearchRef.current = searchId;
    setIsSearchingLocation(true);

    const timeout = window.setTimeout(async () => {
      try {
        const matches = await searchPlaces(trimmed);
        if (latestLocationSearchRef.current !== searchId) return;
        setLocationResults(matches);
        setIsLocationSuggestionsOpen(true);
      } catch {
        if (latestLocationSearchRef.current === searchId) {
          setLocationResults([]);
        }
      } finally {
        if (latestLocationSearchRef.current === searchId) {
          setIsSearchingLocation(false);
        }
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [locationQuery, selectedLocation]);

  const selectLocation = (place: PlaceResult) => {
    latestLocationSearchRef.current += 1;
    setSelectedLocation(place);
    setLocationQuery(place.label);
    setLocationResults([]);
    setIsLocationSuggestionsOpen(false);
    setIsSearchingLocation(false);
  };

  return (
    <motion.nav
      className="fixed top-0 z-50 w-full border-b border-border bg-slate-50/80 backdrop-blur-md"
      initial={false}
      animate={{ y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mx-auto grid h-18 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          onClick={() => setIsMobileMenuOpen(false)}
          className="shrink-0"
        >
          <Logo size="md" />
        </Link>

        {/* Search bar */}
        <form
          action="/events"
          method="get"
          className="relative hidden h-11 w-full max-w-xl justify-self-center rounded-full border border-border bg-white shadow-sm transition-colors focus-within:border-foreground/40 md:flex"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 pl-5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              name="q"
              placeholder="Search events..."
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          <span className="my-auto h-6 w-px bg-border" aria-hidden />
          <div className="relative flex w-44 min-w-0 items-center gap-2 px-3">
            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              name="location"
              value={locationQuery}
              onChange={(event) => {
                setSelectedLocation(null);
                setLocationQuery(event.target.value);
                setIsLocationSuggestionsOpen(true);
              }}
              onFocus={() => {
                if (locationResults.length > 0) {
                  setIsLocationSuggestionsOpen(true);
                }
              }}
              onBlur={() => {
                window.setTimeout(
                  () => setIsLocationSuggestionsOpen(false),
                  150,
                );
              }}
              placeholder="Anywhere"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              autoComplete="off"
            />
            {isSearchingLocation ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
            ) : null}
          </div>
          <input
            type="hidden"
            name="latitude"
            value={selectedLocation ? String(selectedLocation.latitude) : ""}
          />
          <input
            type="hidden"
            name="longitude"
            value={selectedLocation ? String(selectedLocation.longitude) : ""}
          />
          <button
            type="submit"
            aria-label="Search"
            className="mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/90"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          {isLocationSuggestionsOpen && locationQuery.trim() ? (
            <div className="absolute left-1/2 top-full z-50 mt-2 w-80 -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-white py-2 shadow-lg">
              {locationResults.length > 0 ? (
                locationResults.map((place) => (
                  <button
                    key={`${place.latitude}-${place.longitude}-${place.label}`}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectLocation(place)}
                    className="flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="line-clamp-2 text-foreground">
                      {place.label}
                    </span>
                  </button>
                ))
              ) : (
                <div className="px-4 py-3 text-sm text-muted-foreground">
                  {isSearchingLocation
                    ? "Searching places..."
                    : "No places found"}
                </div>
              )}
            </div>
          ) : null}
        </form>

        {/* Right actions */}
        <div className="hidden items-center justify-end gap-2 md:flex">
          {isAuthenticated ? (
            <>
              <Button
                asChild
                className="h-11 rounded-full px-5 text-sm font-semibold"
              >
                <Link href="/dashboard/create">
                  <CalendarPlus className="h-4 w-4" />
                  Create event
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-white p-1 transition-colors hover:bg-muted"
                  >
                    {syncedUser?.avatarUrl ? (
                      <Image
                        src={syncedUser.avatarUrl}
                        alt={syncedUser.email || "User avatar"}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                        {initial}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="space-y-0.5">
                    <div className="text-sm font-semibold text-foreground">
                      {displayName || "Account"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {syncedUser?.email?.trim() || ""}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="cursor-pointer">
                      <Settings className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <UserRound className="h-4 w-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile/account" className="cursor-pointer">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <form
                    ref={logoutFormRef}
                    action="/api/auth/logout"
                    method="post"
                  />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={(event) => {
                      event.preventDefault();
                      logoutFormRef.current?.requestSubmit();
                    }}
                    className="cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                className="h-11 rounded-full px-5 text-sm font-semibold"
                asChild
              >
                <Link href="/login">Log in</Link>
              </Button>
              <Button
                className="h-11 rounded-full px-5 text-sm font-semibold"
                asChild
              >
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <Link
            href="/events"
            aria-label="Search events"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-foreground/70 transition-colors hover:bg-muted"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={
              isMobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {isMobileMenuOpen ? (
        <div className="border-t border-border bg-slate-50 md:hidden">
          <div className="flex flex-col gap-2 px-6 py-4">
            <form
              action="/events"
              method="get"
              className="flex h-11 items-center gap-2 rounded-full border border-border bg-white pl-4 pr-1"
            >
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                type="text"
                name="q"
                placeholder="Search events..."
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>

            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-white hover:text-foreground"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/events"
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-white hover:text-foreground"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Events
            </Link>

            <div className="mt-2 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Button asChild className="w-full text-sm font-semibold">
                    <Link
                      href="/dashboard/create"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <CalendarPlus className="h-4 w-4" />
                      Create event
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full text-sm font-semibold"
                  >
                    <Link
                      href="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Dashboard
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full text-sm font-semibold"
                  >
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Profile
                    </Link>
                  </Button>
                  <form action="/api/auth/logout" method="post">
                    <Button
                      type="submit"
                      variant="ghost"
                      className="w-full justify-start text-sm font-semibold text-destructive hover:text-destructive"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full text-sm font-semibold"
                  >
                    <Link
                      href="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Log in
                    </Link>
                  </Button>
                  <Button asChild className="w-full text-sm font-semibold">
                    <Link
                      href="/register"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Sign up
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </motion.nav>
  );
}
