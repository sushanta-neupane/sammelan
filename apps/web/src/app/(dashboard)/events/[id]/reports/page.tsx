import {
  BarChart3Icon,
  CalendarRangeIcon,
  ReceiptTextIcon,
  Users2Icon,
} from "lucide-react";
import Link from "next/link";
import {
  getEventPayments,
  getEventSubEvents,
  listAttendee,
} from "@/action/event.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildEventReport } from "@/lib/reports/event-report";
import { requireEventAccess } from "../_lib/event-access";
import EventReportExporter from "./_components/EventReportExporter";

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(value);

const percent = (value: number) => `${value.toFixed(0)}%`;

export default async function EventReportsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireEventAccess(id, {
    requiredPermission: "canViewRegistrations",
  });

  const isOnline = event.meta?.eventType === "online";

  const [attendeeResponse, paymentResponse, subEventResponse] =
    await Promise.all([
      listAttendee(id),
      getEventPayments(id),
      // Online events have no sub-events.
      isOnline ? Promise.resolve(null) : getEventSubEvents(id),
    ]);

  const attendees = attendeeResponse.success
    ? (attendeeResponse.data ?? [])
    : [];
  const payments = paymentResponse.success ? (paymentResponse.data ?? []) : [];
  const subEvents = subEventResponse?.success
    ? (subEventResponse.data ?? [])
    : [];

  const report = buildEventReport({ event, attendees, payments, subEvents });

  const overviewCards = [
    {
      label: "Registrations",
      value: report.overview.totalAttendees,
      hint: `${report.overview.confirmedAttendees} confirmed`,
      icon: Users2Icon,
    },
    // Check-in stats are only meaningful for offline events.
    ...(isOnline
      ? []
      : [
          {
            label: "Check-ins",
            value: report.overview.checkedInAttendees,
            hint: `${percent(report.overview.checkInRate)} of confirmed`,
            icon: BarChart3Icon,
          },
        ]),
    {
      label: "Revenue",
      value: formatCurrency(report.overview.totalRevenueCollected),
      hint: `${formatCurrency(report.overview.outstandingRevenue)} pending`,
      icon: ReceiptTextIcon,
    },
    // Sub-events don't exist for online events.
    ...(isOnline
      ? []
      : [
          {
            label: "Sub-events",
            value: report.overview.activeSubEvents,
            hint:
              report.overview.subEventFillRate == null
                ? `${report.overview.assignedSubEvents} assigned`
                : `${percent(report.overview.subEventFillRate)} filled`,
            icon: CalendarRangeIcon,
          },
        ]),
  ];

  return (
    <section className="space-y-6">
      {/* Header — plain text, no card */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Reports
          </h1>
          <p className="mt-1 text-muted-foreground">
            Overview for{" "}
            <span className="font-semibold text-foreground">{event.title}</span>
            .
          </p>
        </div>
        <div className="shrink-0">
          <EventReportExporter
            report={report}
            attendees={attendees}
            payments={payments}
            subEvents={subEvents}
          />
        </div>
      </div>

      {/* Stat grid — white card with connected cells */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div
          className={`grid grid-cols-2 divide-x divide-y divide-border ${
            overviewCards.length >= 4
              ? "sm:grid-cols-4 sm:divide-y-0"
              : overviewCards.length === 3
                ? "sm:grid-cols-3 sm:divide-y-0"
                : "sm:grid-cols-2"
          }`}
        >
          {overviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="px-5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.label}
                  </p>
                  <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {card.value}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {card.hint}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity highlights + schedule */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Activity highlights
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              A snapshot of how the event is performing right now.
            </p>
          </div>

          {report.activityHighlights.length === 0 ? (
            <p className="text-sm text-muted-foreground">No highlights yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {report.activityHighlights.map((highlight) => (
                <li
                  key={highlight}
                  className="py-2.5 text-sm text-foreground first:pt-0 last:pb-0"
                >
                  {highlight}
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Event schedule
              </p>
              <p className="mt-2 text-sm font-medium text-foreground">
                {formatDateTime(report.event.startAt)}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Ends {formatDateTime(report.event.endAt)}
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Registration window
              </p>
              <p className="mt-2 text-sm font-medium text-foreground">
                {formatDateTime(report.event.registrationStartsAt)}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Closes {formatDateTime(report.event.registrationEndsAt)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Breakdown tables */}
      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-foreground">
              Registrations
            </h2>
            {report.registrationStatusBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {report.registrationStatusBreakdown.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-semibold text-foreground">
                      {item.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {!isOnline && (
          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="text-base font-semibold text-foreground">
                Check-ins
              </h2>
              {report.checkInBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No activity yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.checkInBreakdown.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0"
                    >
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-foreground">
              Payment status
            </h2>
            {report.paymentStatusBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No payment records yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {report.paymentStatusBreakdown.map((item) => (
                  <li key={item.label} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {item.count}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatCurrency(item.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-foreground">
              Payment method
            </h2>
            {report.paymentMethodBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No payment method data yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {report.paymentMethodBreakdown.map((item) => (
                  <li key={item.label} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {item.count}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatCurrency(item.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sub-event activity */}
      {report.subEventBreakdown.length > 0 && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Sub-event activity
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Assigned capacity and remaining space per activity.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {report.subEventBreakdown.map((subEvent) => (
                <div
                  key={subEvent.title}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">
                        {subEvent.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground capitalize">
                        {subEvent.type}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        subEvent.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {subEvent.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {[
                      { label: "Assigned", value: subEvent.assignedCount },
                      {
                        label: "Remaining",
                        value: subEvent.remainingCapacity ?? "∞",
                      },
                      { label: "Capacity", value: subEvent.capacity ?? "∞" },
                      {
                        label: "Price",
                        value: formatCurrency(subEvent.price),
                      },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-muted/30 px-3 py-2">
                        <p className="text-xs text-muted-foreground">
                          {stat.label}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-foreground">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <Card>
        <CardContent className="space-y-3 p-6">
          <h2 className="text-base font-semibold text-foreground">
            Quick actions
          </h2>
          <div className="flex flex-col gap-2">
            <Button asChild variant="outline" className="justify-start">
              <Link href={`/events/${id}/attendee`}>Open attendee manager</Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href={`/events/${id}/payments`}>Open payment manager</Link>
            </Button>
            {!isOnline && (
              <>
                <Button asChild variant="outline" className="justify-start">
                  <Link href={`/events/${id}/checkin`}>Open check-in</Link>
                </Button>
                <Button asChild variant="outline" className="justify-start">
                  <Link href={`/events/${id}/sub-events`}>
                    Review sub-events
                  </Link>
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
