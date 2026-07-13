"use client";

import { Heart } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { getTokenAction } from "@/action/auth.action";
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from "@/action/wishlist.action";
import { cn } from "@/lib/utils";

let wishlistIdsPromise: Promise<Set<string>> | null = null;

const getWishlistIds = async () => {
  if (!wishlistIdsPromise) {
    wishlistIdsPromise = getWishlist({ page: 1, limit: 500 }).then(
      (response) => {
        if (!response.success) {
          return new Set<string>();
        }

        return new Set(response.data?.items.map((item) => item.eventId) ?? []);
      },
    );
  }

  return wishlistIdsPromise;
};

type EventWishlistButtonProps = {
  eventId: string;
  eventTitle: string;
  initialIsWishlisted?: boolean;
  variant?: "overlay" | "inline" | "pill";
};

export default function EventWishlistButton({
  eventId,
  eventTitle,
  initialIsWishlisted = false,
  variant = "overlay",
}: EventWishlistButtonProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(initialIsWishlisted);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const loadState = async () => {
      const token = await getTokenAction();
      if (!token) {
        setIsLoggedIn(false);
        return;
      }

      setIsLoggedIn(true);

      if (initialIsWishlisted) {
        return;
      }

      const wishlistIds = await getWishlistIds();
      setIsWishlisted(wishlistIds.has(eventId));
    };

    loadState();
  }, [eventId, initialIsWishlisted]);

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isLoggedIn || isPending) {
      return;
    }

    const nextState = !isWishlisted;
    setIsWishlisted(nextState);

    startTransition(async () => {
      const response = nextState
        ? await addToWishlist(eventId)
        : await removeFromWishlist(eventId);

      if (!response.success) {
        setIsWishlisted(!nextState);
        return;
      }

      const wishlistIds = await getWishlistIds();
      if (nextState) {
        wishlistIds.add(eventId);
      } else {
        wishlistIds.delete(eventId);
      }
    });
  };

  if (!isLoggedIn) {
    return null;
  }

  return (
    <button
      type="button"
      aria-label={
        isWishlisted
          ? `Remove ${eventTitle} from interested`
          : `Mark ${eventTitle} as interested`
      }
      aria-pressed={isWishlisted}
      onClick={handleToggle}
      className={cn(
        "transition-all duration-200",
        variant === "overlay" &&
          (isWishlisted
            ? "absolute right-3 top-3 z-10 rounded-full border border-rose-200 bg-white/95 p-2 text-rose-500 shadow-sm backdrop-blur-md"
            : "absolute right-3 top-3 z-10 rounded-full border border-white/40 bg-slate-950/25 p-2 text-white backdrop-blur-md hover:bg-slate-950/45"),
        variant === "inline" &&
          (isWishlisted
            ? "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500"
            : "inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"),
        variant === "pill" &&
          (isWishlisted
            ? "inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600"
            : "inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-foreground/70 hover:border-foreground/30 hover:bg-muted"),
        isPending && "opacity-70",
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4",
          isWishlisted ? "fill-current" : "fill-transparent",
        )}
      />
      {variant === "pill" ? (
        <span>{isWishlisted ? "Interested" : "I'm interested"}</span>
      ) : null}
    </button>
  );
}
