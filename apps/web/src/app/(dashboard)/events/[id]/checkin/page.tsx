import { getEventSubEvents } from "@/action/event.action";
import { requireEventAccess } from "../_lib/event-access";
import CheckInClient from "./_components/CheckInClient";

export default async function CheckInPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireEventAccess(id, {
    requiredPermission: "canCheckIn",
  });

  const subEventResult = await getEventSubEvents(id);
  const subEvents = subEventResult.success ? (subEventResult.data ?? []) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Check-in
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Scan tickets for{" "}
          <span className="font-semibold text-foreground">{event.title}</span>{" "}
          using camera or a barcode reader.
        </p>
      </div>

      <CheckInClient
        eventId={id}
        eventTitle={event.title}
        subEvents={subEvents}
      />
    </div>
  );
}
