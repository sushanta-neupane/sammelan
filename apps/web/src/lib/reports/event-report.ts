import type {
  AttendeeType,
  EventPaymentType,
  EventType,
  SubEventType,
} from "@/lib/types/event.types";

type BreakdownItem = {
  label: string;
  count: number;
};

type PaymentBreakdownItem = BreakdownItem & {
  amount: number;
};

export type EventReportData = {
  generatedAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: "online" | "offline";
    location: string | null;
    platform: string | null;
    startAt: string;
    endAt: string;
    registrationStartsAt: string | null;
    registrationEndsAt: string | null;
    isPaid: boolean;
    price: number;
  };
  overview: {
    totalAttendees: number;
    confirmedAttendees: number;
    pendingAttendees: number;
    cancelledAttendees: number;
    checkedInAttendees: number;
    notCheckedInAttendees: number;
    totalRevenueCollected: number;
    outstandingRevenue: number;
    averageCompletedPayment: number;
    registrationConversionRate: number;
    checkInRate: number;
    activeSubEvents: number;
    assignedSubEvents: number;
    totalSubEventCapacity: number | null;
    subEventFillRate: number | null;
  };
  registrationStatusBreakdown: BreakdownItem[];
  checkInBreakdown: BreakdownItem[];
  paymentStatusBreakdown: PaymentBreakdownItem[];
  paymentMethodBreakdown: PaymentBreakdownItem[];
  subEventBreakdown: Array<{
    title: string;
    type: string;
    assignedCount: number;
    capacity: number | null;
    remainingCapacity: number | null;
    price: number;
    isActive: boolean;
  }>;
  activityHighlights: string[];
};

const titleCase = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const toBreakdown = (counts: Map<string, number>): BreakdownItem[] =>
  Array.from(counts.entries())
    .map(([label, count]) => ({
      label: titleCase(label),
      count,
    }))
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label),
    );

const toPaymentBreakdown = (
  counts: Map<string, { count: number; amount: number }>,
): PaymentBreakdownItem[] =>
  Array.from(counts.entries())
    .map(([label, summary]) => ({
      label: titleCase(label),
      count: summary.count,
      amount: summary.amount,
    }))
    .sort(
      (left, right) => right.amount - left.amount || right.count - left.count,
    );

const pushCount = (map: Map<string, number>, key: string) => {
  map.set(key, (map.get(key) ?? 0) + 1);
};

const pushPayment = (
  map: Map<string, { count: number; amount: number }>,
  key: string,
  amount: number,
) => {
  const current = map.get(key) ?? { count: 0, amount: 0 };
  current.count += 1;
  current.amount += amount;
  map.set(key, current);
};

const roundToTwo = (value: number) => Math.round(value * 100) / 100;

export const buildEventReport = ({
  event,
  attendees,
  payments,
  subEvents,
}: {
  event: EventType;
  attendees: AttendeeType[];
  payments: EventPaymentType[];
  subEvents: SubEventType[];
}): EventReportData => {
  const registrationStatusCounts = new Map<string, number>();
  const checkInCounts = new Map<string, number>();
  const paymentStatusCounts = new Map<
    string,
    { count: number; amount: number }
  >();
  const paymentMethodCounts = new Map<
    string,
    { count: number; amount: number }
  >();

  let confirmedAttendees = 0;
  let pendingAttendees = 0;
  let cancelledAttendees = 0;
  let checkedInAttendees = 0;

  attendees.forEach((attendee) => {
    const registrationStatus = attendee.status || "unknown";
    const checkInStatus = attendee.ticket?.checkInStatus || "not_checked_in";

    pushCount(registrationStatusCounts, registrationStatus);
    pushCount(checkInCounts, checkInStatus);

    if (registrationStatus === "confirmed") confirmedAttendees += 1;
    if (registrationStatus === "pending") pendingAttendees += 1;
    if (registrationStatus === "cancelled") cancelledAttendees += 1;
    if (checkInStatus === "checked_in") checkedInAttendees += 1;
  });

  let totalRevenueCollected = 0;
  let outstandingRevenue = 0;
  let completedPayments = 0;

  payments.forEach((payment) => {
    pushPayment(
      paymentStatusCounts,
      payment.status || "unknown",
      payment.amount,
    );
    pushPayment(
      paymentMethodCounts,
      payment.method || "unknown",
      payment.amount,
    );

    if (payment.status === "completed") {
      totalRevenueCollected += payment.amount;
      completedPayments += 1;
    }

    if (payment.status === "pending" || payment.status === "initiated") {
      outstandingRevenue += payment.amount;
    }
  });

  const activeSubEvents = subEvents.filter(
    (subEvent) => subEvent.isActive,
  ).length;
  const assignedSubEvents = subEvents.reduce(
    (sum, subEvent) => sum + (subEvent.assignedCount ?? 0),
    0,
  );

  const capacities = subEvents
    .map((subEvent) => subEvent.capacity)
    .filter((capacity): capacity is number => typeof capacity === "number");

  const totalSubEventCapacity = capacities.length
    ? capacities.reduce((sum, capacity) => sum + capacity, 0)
    : null;

  const subEventFillRate = totalSubEventCapacity
    ? roundToTwo((assignedSubEvents / totalSubEventCapacity) * 100)
    : null;

  const totalAttendees = attendees.length;
  const notCheckedInAttendees = Math.max(
    totalAttendees - checkedInAttendees,
    0,
  );
  const registrationConversionRate = totalAttendees
    ? roundToTwo((confirmedAttendees / totalAttendees) * 100)
    : 0;
  const checkInRate = confirmedAttendees
    ? roundToTwo((checkedInAttendees / confirmedAttendees) * 100)
    : 0;
  const averageCompletedPayment = completedPayments
    ? roundToTwo(totalRevenueCollected / completedPayments)
    : 0;

  const activityHighlights = [
    `${confirmedAttendees} confirmed attendees out of ${totalAttendees} total registrations.`,
    `${checkedInAttendees} attendees have checked in so far, a ${checkInRate}% check-in rate against confirmed registrations.`,
    payments.length > 0
      ? `Rs ${roundToTwo(totalRevenueCollected)} has been collected across ${completedPayments} completed payments.`
      : "No payment records have been captured for this event yet.",
    subEvents.length > 0
      ? `${activeSubEvents} active sub-events are running with ${assignedSubEvents} assigned access passes.`
      : "No sub-events have been configured for this event yet.",
  ];

  return {
    generatedAt: new Date().toISOString(),
    event: {
      id: event.id,
      title: event.title,
      slug: event.slug,
      status: event.status ?? "draft",
      eventType: event.meta?.eventType ?? "offline",
      location: event.location ?? null,
      platform: event.meta?.platform ?? null,
      startAt: event.startAt,
      endAt: event.endAt,
      registrationStartsAt: event.registrationStartsAt ?? null,
      registrationEndsAt: event.registrationEndsAt ?? null,
      isPaid: event.isPaid,
      price: event.price,
    },
    overview: {
      totalAttendees,
      confirmedAttendees,
      pendingAttendees,
      cancelledAttendees,
      checkedInAttendees,
      notCheckedInAttendees,
      totalRevenueCollected: roundToTwo(totalRevenueCollected),
      outstandingRevenue: roundToTwo(outstandingRevenue),
      averageCompletedPayment,
      registrationConversionRate,
      checkInRate,
      activeSubEvents,
      assignedSubEvents,
      totalSubEventCapacity,
      subEventFillRate,
    },
    registrationStatusBreakdown: toBreakdown(registrationStatusCounts),
    checkInBreakdown: toBreakdown(checkInCounts),
    paymentStatusBreakdown: toPaymentBreakdown(paymentStatusCounts),
    paymentMethodBreakdown: toPaymentBreakdown(paymentMethodCounts),
    subEventBreakdown: subEvents
      .map((subEvent) => {
        const assignedCount = subEvent.assignedCount ?? 0;
        const remainingCapacity =
          typeof subEvent.capacity === "number"
            ? Math.max(subEvent.capacity - assignedCount, 0)
            : null;

        return {
          title: subEvent.title,
          type: titleCase(subEvent.type),
          assignedCount,
          capacity: subEvent.capacity ?? null,
          remainingCapacity,
          price: subEvent.price,
          isActive: subEvent.isActive,
        };
      })
      .sort((left, right) => right.assignedCount - left.assignedCount),
    activityHighlights,
  };
};
