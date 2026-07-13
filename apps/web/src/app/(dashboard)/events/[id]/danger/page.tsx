import { requireEventAccess } from "../_lib/event-access";
import EventDangerZone from "../manage/_components/EventDangerZone";

export default async function EventDangerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireEventAccess(id, { requireOwner: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          {event.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Irreversible actions for this event.
        </p>
      </div>

      <EventDangerZone eventId={id} eventTitle={event.title} />
    </div>
  );
}
