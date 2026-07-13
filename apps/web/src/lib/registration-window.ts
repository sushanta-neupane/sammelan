import type { EventType } from "@/lib/types/event.types";

export type RegistrationWindowState = {
  isOpen: boolean;
  reason: "open" | "not_started" | "ended";
  message: string;
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export const getRegistrationWindowState = (
  event: Pick<EventType, "registrationStartsAt" | "registrationEndsAt">,
  now = new Date(),
): RegistrationWindowState => {
  const startsAtValue = event.registrationStartsAt;
  const endsAtValue = event.registrationEndsAt;
  const startsAt = startsAtValue ? new Date(startsAtValue) : null;
  const endsAt = endsAtValue ? new Date(endsAtValue) : null;

  if (
    startsAtValue &&
    startsAt &&
    Number.isFinite(startsAt.getTime()) &&
    now < startsAt
  ) {
    return {
      isOpen: false,
      reason: "not_started",
      message: `Registration opens on ${formatDateTime(startsAtValue)}.`,
    };
  }

  if (endsAt && Number.isFinite(endsAt.getTime()) && now > endsAt) {
    return {
      isOpen: false,
      reason: "ended",
      message: "Registration is no longer available for this event.",
    };
  }

  return {
    isOpen: true,
    reason: "open",
    message: "Registration is open.",
  };
};
