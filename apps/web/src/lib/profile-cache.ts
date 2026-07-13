"use client";

import { useEffect, useMemo, useState } from "react";
import type { UserType } from "@/lib/types/auth.types";

export const PROFILE_CACHE_KEY = "ems:user-profile";
export const PROFILE_UPDATED_EVENT = "ems:user-profile-updated";

export type CachedUserProfile = UserType["user"];

const canUseStorage = () => typeof window !== "undefined";

export const readCachedUserProfile = (): CachedUserProfile | null => {
  if (!canUseStorage()) return null;

  try {
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedUserProfile;
  } catch {
    return null;
  }
};

export const writeCachedUserProfile = (
  user: CachedUserProfile | null,
  options?: { emitEvent?: boolean },
) => {
  if (!canUseStorage()) return;

  try {
    if (!user) {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
    } else {
      window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(user));
    }

    if (options?.emitEvent !== false) {
      window.dispatchEvent(
        new CustomEvent(PROFILE_UPDATED_EVENT, {
          detail: user,
        }),
      );
    }
  } catch {
    // Ignore storage errors and keep the in-memory UI path working.
  }
};

const sameUser = (
  left?: Pick<CachedUserProfile, "id" | "email"> | null,
  right?: Pick<CachedUserProfile, "id" | "email"> | null,
) => {
  if (!left || !right) return false;
  return left.id === right.id || left.email === right.email;
};

export const mergeCachedUserProfile = (
  serverUser?: CachedUserProfile | null,
  cachedUser?: CachedUserProfile | null,
) => {
  if (!cachedUser) return serverUser ?? null;
  if (!serverUser) return cachedUser;
  if (!sameUser(serverUser, cachedUser)) return serverUser;

  return {
    ...serverUser,
    ...cachedUser,
  };
};

export const useSyncedUserProfile = (serverUser?: CachedUserProfile | null) => {
  const [cachedUser, setCachedUser] = useState<CachedUserProfile | null>(null);

  useEffect(() => {
    setCachedUser(readCachedUserProfile());

    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<CachedUserProfile | null>;
      setCachedUser(customEvent.detail ?? readCachedUserProfile());
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === PROFILE_CACHE_KEY) {
        setCachedUser(readCachedUserProfile());
      }
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (serverUser) {
      writeCachedUserProfile(mergeCachedUserProfile(serverUser, cachedUser), {
        emitEvent: false,
      });
    }
  }, [serverUser, cachedUser]);

  return useMemo(
    () => mergeCachedUserProfile(serverUser, cachedUser),
    [serverUser, cachedUser],
  );
};
