import { Card, CardContent } from "@/components/ui/card";
import { requireEventAccess } from "../_lib/event-access";
import EventStatusControl from "./_components/EventStatusControl";

export default async function EventManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireEventAccess(id, {
    requiredPermission: "canViewEvent",
  });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">
          {event.title}
        </h1>
        <p className="mt-1 text-sm capitalize text-muted-foreground">
          {event.meta?.eventType ?? "offline"} event
        </p>
      </div>

      {/* Stats — connected cells inside a white Card */}
      <Card>
        <CardContent className="p-0">
          <div className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl">
            <div className="px-5 py-5">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Status
              </p>
              <p className="mt-1.5 text-xl font-semibold capitalize text-foreground">
                {event.status ?? "draft"}
              </p>
            </div>
            <div className="px-5 py-5">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Attendees
              </p>
              <p className="mt-1.5 text-xl font-semibold text-foreground">
                {event.attendees?.total ?? 0}
              </p>
            </div>
            <div className="px-5 py-5">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Event type
              </p>
              <p className="mt-1.5 text-xl font-semibold capitalize text-foreground">
                {event.meta?.eventType ?? "offline"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Publish control */}
      <Card>
        <CardContent className="p-6">
          <EventStatusControl eventId={id} status={event.status ?? "draft"} />
        </CardContent>
      </Card>
    </div>
  );
}
