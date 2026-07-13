import type { EventType } from "@/lib/types/event.types";

export type DateRange = "any" | "today" | "this-week" | "this-month";

// Resolves the [start, end) window (in ms) for a date filter, anchored to the
// current local day. `end` is exclusive. Returns null for "any" (no filtering).
const getDateRangeBounds = (
  range: DateRange,
  now: Date = new Date(),
): { start: number; end: number } | null => {
  if (range === "any") return null;

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const end = new Date(startOfToday);

  if (range === "today") {
    end.setDate(end.getDate() + 1);
  } else if (range === "this-week") {
    // Treat Sunday as the last day of the week (ISO Mon–Sun). getDay() returns
    // 0 for Sunday, so the remaining days in the week is (7 - getDay()) % 7.
    const daysUntilEndOfWeek = (7 - startOfToday.getDay()) % 7;
    end.setDate(end.getDate() + daysUntilEndOfWeek + 1);
  } else {
    // this-month: through the end of the current calendar month.
    end.setFullYear(now.getFullYear(), now.getMonth() + 1, 1);
  }

  return { start: startOfToday.getTime(), end: end.getTime() };
};

export const matchesDateRange = (
  event: EventType,
  range: DateRange,
): boolean => {
  const bounds = getDateRangeBounds(range);
  if (!bounds) return true;

  const startsAt = new Date(event.startAt).getTime();
  if (Number.isNaN(startsAt)) return false;

  return startsAt >= bounds.start && startsAt < bounds.end;
};
