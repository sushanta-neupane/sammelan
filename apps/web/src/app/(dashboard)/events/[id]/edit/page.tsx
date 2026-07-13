import { requireEventAccess } from "../_lib/event-access";
import EventjoyEditEventForm from "./ui/EventjoyEditEventForm";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireEventAccess(id, {
    requiredPermission: "canEditEvent",
  });

  return <EventjoyEditEventForm eventId={id} initialEvent={event} />;
}
