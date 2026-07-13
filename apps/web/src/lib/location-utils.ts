"use client";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type PlaceResult = Coordinates & {
  label: string;
};

export const USER_LOCATION_CACHE_KEY = "ems:browser-location";
const LEGACY_USER_LOCATION_CACHE_KEY = "ems:user-location";

const EARTH_RADIUS_KM = 6371;

const isValidCoordinates = (value: unknown): value is Coordinates => {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<Coordinates>;
  return (
    typeof candidate.latitude === "number" &&
    Number.isFinite(candidate.latitude) &&
    typeof candidate.longitude === "number" &&
    Number.isFinite(candidate.longitude) &&
    !(candidate.latitude === 0 && candidate.longitude === 0)
  );
};

export const readCachedCoordinates = (): Coordinates | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(USER_LOCATION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (isValidCoordinates(parsed)) return parsed;
    window.localStorage.removeItem(USER_LOCATION_CACHE_KEY);
    return null;
  } catch {
    return null;
  }
};

export const writeCachedCoordinates = (coordinates: Coordinates | null) => {
  if (typeof window === "undefined") return;

  if (!coordinates || !isValidCoordinates(coordinates)) {
    window.localStorage.removeItem(USER_LOCATION_CACHE_KEY);
    window.localStorage.removeItem(LEGACY_USER_LOCATION_CACHE_KEY);
    return;
  }

  window.localStorage.setItem(
    USER_LOCATION_CACHE_KEY,
    JSON.stringify(coordinates),
  );
  window.localStorage.removeItem(LEGACY_USER_LOCATION_CACHE_KEY);
};

const toRadians = (value: number) => (value * Math.PI) / 180;

export const haversineDistanceKm = (
  origin: Coordinates,
  target: Coordinates,
) => {
  const dLat = toRadians(target.latitude - origin.latitude);
  const dLon = toRadians(target.longitude - origin.longitude);
  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(target.latitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const searchPlaces = async (query: string) => {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to search places");
  }

  const payload = (await response.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
  }>;

  return payload.map((item) => ({
    label: item.display_name,
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  }));
};

export const reverseGeocode = async (coordinates: Coordinates) => {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "geocodejson");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("lat", String(coordinates.latitude));
  url.searchParams.set("lon", String(coordinates.longitude));

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to resolve location");
  }

  const payload = (await response.json()) as {
    features?: Array<{
      properties?: {
        geocoding?: {
          name?: string;
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          suburb?: string;
          county?: string;
          district?: string;
          state?: string;
          region?: string;
          country?: string;
          label?: string;
        };
      };
    }>;
  };

  const geocoding = payload.features?.[0]?.properties?.geocoding;
  if (!geocoding) {
    return null;
  }

  const name = (
    geocoding.city ??
    geocoding.town ??
    geocoding.village ??
    geocoding.municipality ??
    geocoding.suburb ??
    geocoding.county ??
    geocoding.district ??
    geocoding.state ??
    geocoding.region ??
    geocoding.name ??
    geocoding.label ??
    geocoding.country ??
    ""
  ).trim();

  return name.length > 1 ? name : null;
};

export const resolveLocationName = async (coordinates: Coordinates) => {
  return reverseGeocode(coordinates).catch(() => null);
};

export const fetchIpCoordinates = async (): Promise<Coordinates | null> => {
  try {
    const response = await fetch("https://ipapi.co/json/", {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      latitude?: number;
      longitude?: number;
    };

    if (
      typeof payload.latitude !== "number" ||
      typeof payload.longitude !== "number"
    ) {
      return null;
    }

    return {
      latitude: payload.latitude,
      longitude: payload.longitude,
    };
  } catch {
    return null;
  }
};

export const getBrowserCoordinates = () =>
  new Promise<Coordinates>((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not available"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(error),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  });
