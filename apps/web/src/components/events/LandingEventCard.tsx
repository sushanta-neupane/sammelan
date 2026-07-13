import { Heart, MapPin, Monitor } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { EventType } from "@/lib/types/event.types";

function formatShortDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Date TBD";

  const dateLabel = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeLabel = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return `${dateLabel} · ${timeLabel} NPT`;
}

function getEventModeLabel(event: EventType) {
  if (event.meta?.eventType === "online") return "Online";
  if (!event.location) return "Online";
  return "In-person";
}

function getPriceLabel(event: EventType) {
  if (!event.isPaid || event.price <= 0) {
    return "Free";
  }

  return null;
}

function AvatarSlot({
  person,
}: {
  person?: { name: string; avatarUrl: string };
}) {
  const hasImage = Boolean(person?.avatarUrl);
  const initial = person?.name?.trim()?.charAt(0)?.toUpperCase() ?? "";

  return (
    <span
      className="inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-muted text-[11px] font-semibold text-muted-foreground ring-2 ring-white"
      title={person?.name}
    >
      {hasImage ? (
        <Image
          src={person?.avatarUrl ?? ""}
          alt={person?.name ?? "Attendee"}
          width={28}
          height={28}
          className="h-full w-full object-cover"
        />
      ) : (
        initial || (
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-4 w-4"
            role="img"
            aria-label="Attendee placeholder"
          >
            <title>Attendee placeholder</title>
            <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-8 9a8 8 0 0 1 16 0v1H4v-1Z" />
          </svg>
        )
      )}
    </span>
  );
}

function AttendeeStack({ attendees }: { attendees: EventType["attendees"] }) {
  if (!attendees || attendees.total <= 0) return null;

  const total = attendees.total;
  const first = attendees.firstThree[0];
  const second = attendees.firstThree[1];
  const slotsShown = Math.min(total, 2);
  const overflow = total - slotsShown;

  return (
    <div className="flex items-center -space-x-2">
      {total >= 1 ? <AvatarSlot person={first} /> : null}
      {total >= 2 ? <AvatarSlot person={second} /> : null}
      {overflow > 0 ? (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-2 ring-white">
          {overflow > 99 ? "99+" : overflow}
        </span>
      ) : null}
    </div>
  );
}

export default function LandingEventCard({
  event,
  href,
  hideInterestedButton = false,
}: {
  event: EventType;
  href?: string;
  hideInterestedButton?: boolean;
}) {
  const modeLabel = getEventModeLabel(event);
  const dateTimeLabel = formatShortDateTime(event.startAt);
  const priceLabel = getPriceLabel(event);
  const imageSrc =
    event.coverImage || event.thumbnail || "/placeholder-event.jpg";
  const interestedCount = event.interestedCount ?? 0;
  const locationLabel =
    event.meta?.eventType === "online"
      ? event.meta?.platform || "Online event"
      : event.meta?.locationLabel || event.location || "Location TBD";
  const tags = event.meta?.tags?.filter(Boolean).slice(0, 3) ?? [];

  return (
    <div className="group">
      <Link href={href ?? `/events/${event.id}`} className="block">
        <div className="relative mb-3 overflow-hidden rounded-xl">
          <div className="relative h-45 w-full">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          {priceLabel ? (
            <span className="absolute left-3 top-3 rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-900 shadow-sm">
              {priceLabel}
            </span>
          ) : null}
        </div>

        <h3 className="font-display line-clamp-1 text-xl font-bold tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
          {event.title}
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{dateTimeLabel}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
            <Monitor className="h-3.5 w-3.5" />
            {modeLabel}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" />
          <p className="line-clamp-1">{locationLabel}</p>
        </div>
        {tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </Link>

      <div className="mt-3 flex items-center justify-between gap-3">
        {!hideInterestedButton && interestedCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Heart className="h-3.5 w-3.5" />
            {interestedCount} interested
          </span>
        ) : (
          <span />
        )}

        <AttendeeStack attendees={event.attendees} />
      </div>
    </div>
  );
}
