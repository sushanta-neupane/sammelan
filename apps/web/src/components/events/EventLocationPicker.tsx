"use client";

import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type Coordinates,
  getBrowserCoordinates,
  type PlaceResult,
  resolveLocationName,
  searchPlaces,
} from "@/lib/location-utils";

type EventLocationPickerProps = {
  value: string;
  coordinates: Coordinates | null;
  onSelect: (selection: PlaceResult) => void;
  onClear: () => void;
};

type LeafletMap = {
  on: (
    event: string,
    handler: (event: { latlng: Coordinates }) => void,
  ) => void;
  off: (event: string) => void;
  setView: (center: [number, number], zoom: number) => void;
  remove: () => void;
};

type LeafletMarker = {
  setLatLng: (latlng: [number, number]) => void;
  addTo: (map: LeafletMap) => LeafletMarker;
  remove: () => void;
};

type LeafletApi = {
  map: (element: HTMLElement) => LeafletMap;
  tileLayer: (
    url: string,
    options: Record<string, unknown>,
  ) => { addTo: (map: LeafletMap) => void };
  marker: (latlng: [number, number]) => LeafletMarker;
};

declare global {
  interface Window {
    L?: LeafletApi;
  }
}

const DEFAULT_CENTER: Coordinates = {
  latitude: 27.7172,
  longitude: 85.324,
};

let leafletLoader: Promise<LeafletApi> | null = null;

const ensureLeafletCss = () => {
  if (document.querySelector('link[data-leaflet-css="true"]')) {
    return;
  }

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  link.setAttribute("data-leaflet-css", "true");
  document.head.appendChild(link);
};

const loadLeaflet = (): Promise<LeafletApi> => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Leaflet can only load in the browser."));
  }

  if (window.L) {
    return Promise.resolve(window.L);
  }

  if (leafletLoader) {
    return leafletLoader;
  }

  leafletLoader = new Promise((resolve, reject) => {
    ensureLeafletCss();

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-leaflet-script="true"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.L) resolve(window.L);
      });
      existingScript.addEventListener("error", () => {
        reject(new Error("Failed to load map library."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.defer = true;
    script.setAttribute("data-leaflet-script", "true");
    script.onload = () => {
      if (window.L) {
        resolve(window.L);
      } else {
        reject(new Error("Map library loaded without API."));
      }
    };
    script.onerror = () => reject(new Error("Failed to load map library."));
    document.body.appendChild(script);
  });

  return leafletLoader;
};

export default function EventLocationPicker({
  value,
  coordinates,
  onSelect,
  onClear,
}: EventLocationPickerProps) {
  const DEBOUNCE_MS = 400;
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const latestSearchIdRef = useRef(0);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const commitSelection = useCallback((selection: PlaceResult) => {
    latestSearchIdRef.current += 1;
    setQuery(selection.label);
    setResults([]);
    setSearching(false);
    setError(null);
    onSelectRef.current(selection);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const setupMap = async () => {
      if (!mapContainerRef.current || mapRef.current) return;

      try {
        const L = await loadLeaflet();
        if (!isMounted || !mapContainerRef.current) return;

        const center = coordinates ?? DEFAULT_CENTER;
        const map = L.map(mapContainerRef.current);
        mapRef.current = map;
        map.setView([center.latitude, center.longitude], coordinates ? 15 : 12);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        if (coordinates) {
          markerRef.current = L.marker([
            coordinates.latitude,
            coordinates.longitude,
          ]).addTo(map);
        }
      } catch (mapError) {
        setError(
          mapError instanceof Error
            ? mapError.message
            : "Failed to load the map.",
        );
      } finally {
        if (isMounted) {
          setMapLoading(false);
        }
      }
    };

    setupMap();

    return () => {
      isMounted = false;
      markerRef.current?.remove();
      mapRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
    };
  }, [coordinates]);

  useEffect(() => {
    if (!mapRef.current) return;

    const center = coordinates ?? DEFAULT_CENTER;
    mapRef.current.setView(
      [center.latitude, center.longitude],
      coordinates ? 15 : 12,
    );

    if (!window.L) return;

    if (coordinates) {
      if (markerRef.current) {
        markerRef.current.setLatLng([
          coordinates.latitude,
          coordinates.longitude,
        ]);
      } else {
        markerRef.current = window.L.marker([
          coordinates.latitude,
          coordinates.longitude,
        ]).addTo(mapRef.current);
      }
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [coordinates]);

  const handleSearch = useCallback(
    async (input = query) => {
      const trimmed = input.trim();
      if (!trimmed) {
        setResults([]);
        setError(null);
        return;
      }

      const searchId = latestSearchIdRef.current + 1;
      latestSearchIdRef.current = searchId;
      setSearching(true);
      setError(null);

      try {
        const matches = await searchPlaces(trimmed);
        if (searchId !== latestSearchIdRef.current) return;
        setResults(matches);
        if (matches.length === 0) {
          setError("No matching places found.");
        }
      } catch (searchError) {
        if (searchId !== latestSearchIdRef.current) return;
        setError(
          searchError instanceof Error
            ? searchError.message
            : "Failed to search places.",
        );
      } finally {
        if (searchId === latestSearchIdRef.current) {
          setSearching(false);
        }
      }
    },
    [query],
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      latestSearchIdRef.current += 1;
      setResults([]);
      setSearching(false);
      setError(null);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void handleSearch(query);
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [query, handleSearch]);

  const handleUseCurrentLocation = async () => {
    setDetecting(true);
    setError(null);

    try {
      const nextCoordinates = await getBrowserCoordinates();
      const label =
        (await resolveLocationName(nextCoordinates)) ||
        `${nextCoordinates.latitude.toFixed(5)}, ${nextCoordinates.longitude.toFixed(5)}`;
      const selection = { ...nextCoordinates, label };
      commitSelection(selection);
    } catch (locationError) {
      setError(
        locationError instanceof Error
          ? locationError.message
          : "Failed to detect your location.",
      );
    } finally {
      setDetecting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-muted/20 p-4">
      <div>
        <p className="text-sm font-semibold text-foreground">Map location</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Search for a place or use your current location. Suggestions appear
          while you type.
        </p>
      </div>

      <div className="relative z-30 flex flex-col gap-3 lg:flex-row">
        <div className="relative z-30 flex-1 space-y-2">
          <Label htmlFor="event-location-search">Search place</Label>
          <div className="flex gap-2">
            <Input
              id="event-location-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search venue, city, or landmark"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSearch()}
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Search
            </Button>
          </div>

          {query.trim() && (searching || results.length > 0) ? (
            <div className="absolute left-0 right-0 top-full z-[120] mt-2 overflow-hidden rounded-2xl border border-border bg-background/95 shadow-2xl backdrop-blur">
              <div className="max-h-72 overflow-y-auto p-2">
                {searching ? (
                  <div className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching places...
                  </div>
                ) : (
                  results.map((result) => {
                    const isSelected =
                      coordinates?.latitude === result.latitude &&
                      coordinates?.longitude === result.longitude;

                    return (
                      <button
                        key={`${result.latitude}-${result.longitude}-${result.label}`}
                        type="button"
                        onClick={() => commitSelection(result)}
                        className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition ${
                          isSelected
                            ? "bg-primary/10 text-primary"
                            : "hover:bg-muted"
                        }`}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {result.label}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {result.latitude.toFixed(6)},{" "}
                            {result.longitude.toFixed(6)}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleUseCurrentLocation}
          >
            {detecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
            Use my location
          </Button>
          {coordinates ? (
            <Button type="button" variant="ghost" onClick={onClear}>
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      <div className="relative z-0 space-y-3">
        <div className="overflow-hidden rounded-2xl border border-border bg-background">
          <div ref={mapContainerRef} className="h-72 w-full" />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {mapLoading ? <span>Loading map...</span> : null}
        </div>
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      {coordinates ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Latitude
            </p>
            <p className="text-sm font-medium text-foreground">
              {coordinates.latitude.toFixed(6)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Longitude
            </p>
            <p className="text-sm font-medium text-foreground">
              {coordinates.longitude.toFixed(6)}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
