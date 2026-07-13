"use client";
import { BookmarkIcon, CalendarIcon, MapPinIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getTokenAction } from "@/action/auth.action";
import { addToWishlist, removeFromWishlist } from "@/action/wishlist.action";
import type { EventType } from "@/lib/types/event.types";
import { cn, stripHtml } from "@/lib/utils";

interface EventCardProps {
  event: EventType;
  showEditButton?: boolean;
  isWishlisted?: boolean;
}

export default function EventCard({
  event,
  showEditButton = false,
  isWishlisted: initialIsWishlisted = false,
}: EventCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(initialIsWishlisted);
  const startDate = new Date(event.startAt);
  const endDate = new Date(event.endAt);
  const isSameDay = startDate.toDateString() === endDate.toDateString();
  const dateDisplay = isSameDay
    ? startDate.toLocaleDateString()
    : `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
  const timeDisplay = `${startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} - ${endDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = await getTokenAction();
      if (token) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    };

    checkLoggedIn();
  }, []);

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const newStatus = !isWishlisted;
    setIsWishlisted(newStatus);

    try {
      if (newStatus) {
        await addToWishlist(event.id);
      } else {
        await removeFromWishlist(event.id);
      }
    } catch (error) {
      setIsWishlisted(!newStatus);
      console.error("Failed to update wishlist:", error);
    }
  };

  const imageBlock = (
    <div className="relative  aspect-16/10 w-full overflow-hidden rounded-[2rem]">
      <Image
        src={event.coverImage || event.thumbnail || "/placeholder-event.jpg"}
        alt={event.title}
        fill
        className="object-cover"
      />

      {!showEditButton && isLoggedIn && (
        <button
          type="button"
          onClick={handleWishlistToggle}
          className={cn(
            "absolute top-4 right-4 p-2 rounded-full backdrop-blur-md transition-all duration-300 z-10",
            "group-hover:opacity-100 opacity-0 md:opacity-0", // Hidden by default, shown on hover
            isWishlisted
              ? "bg-white/20 hover:bg-white/40 opacity-100 md:opacity-100"
              : "bg-black/20 hover:bg-black/40",
          )}
        >
          <BookmarkIcon
            size={22}
            className={cn(
              "transition-colors duration-300",
              isWishlisted ? "text-white fill-white" : "text-white fill-none",
            )}
            strokeWidth={2.5}
          />
        </button>
      )}
    </div>
  );

  const contentBlock = (
    <div className="flex flex-col gap-1 px-1">
      <h3 className="text-[22px] font-display font-bold text-foreground leading-[1.2] tracking-tight">
        {event.title}
      </h3>
      <div className="flex flex-col gap-0.5 ">
        <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          <CalendarIcon size={16} />
          <span>
            {dateDisplay} • {timeDisplay}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[15px] font-medium text-muted-foreground">
          <MapPinIcon size={16} />
          <span>{event.location}</span>
        </div>
      </div>
      {event.description && (
        <p className="text-[15px] text-muted-foreground  line-clamp-2">
          {stripHtml(event.description)}
        </p>
      )}
      {event.meta?.tags && event.meta.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {event.meta.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 bg-muted text-foreground/80 rounded-full text-xs font-medium"
            >
              {tag}
            </span>
          ))}
          {event.meta.tags.length > 3 && (
            <span className="text-xs text-muted-foreground">
              +{event.meta.tags.length - 3} more
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (showEditButton) {
    return (
      <div className="group flex flex-col gap-4">
        <Link href={`/events/${event.id}/manage`}>{imageBlock}</Link>
        <Link
          href={`/events/${event.id}/manage`}
          className="hover:opacity-80 transition-opacity"
        >
          {contentBlock}
        </Link>
      </div>
    );
  }

  return (
    <Link
      href={`/events/${event.id}`}
      className="group cursor-pointer flex flex-col gap-4"
    >
      {imageBlock}
      {contentBlock}
    </Link>
  );
}
