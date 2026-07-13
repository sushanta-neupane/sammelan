import { getEventSubEvents } from "@/action/event.action";
import { requireEventAccess } from "../_lib/event-access";
import SubEventsManager from "./_components/SubEventsManager";

export default async function EventSubEventsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ event }, subEventsResponse] = await Promise.all([
    requireEventAccess(id, { requiredPermission: "canEditEvent" }),
    getEventSubEvents(id),
  ]);

  const subEvents = subEventsResponse.success
    ? (subEventsResponse.data ?? [])
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Sub-events
        </h1>
        <p className="mt-1 text-muted-foreground">
          Optional add-ons, passes, or access blocks for{" "}
          <span className="font-semibold text-foreground">{event.title}</span>.
        </p>
      </div>

      <SubEventsManager eventId={id} initialSubEvents={subEvents} />
    </div>
  );
}
