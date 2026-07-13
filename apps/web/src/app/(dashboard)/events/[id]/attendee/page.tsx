import { redirect } from "next/navigation";
import { getEventSubEvents, listAttendee } from "@/action/event.action";
import { requireEventAccess } from "../_lib/event-access";
import AttendeesDataTable from "./_components/AttendeesDataTable";
import BulkBadgeExportDialog from "./_components/BulkBadgeExportDialog";
import RefreshButton from "./_components/RefreshButton";

const AttendeesListPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  if (!id) redirect("/dashboard");
  const { event } = await requireEventAccess(id, {
    requiredPermission: "canViewRegistrations",
  });

  const isOnline = event.meta?.eventType === "online";

  const result = await listAttendee(id);
  // Online events don't have sub-events; skip the request entirely.
  const subEventResult = isOnline ? null : await getEventSubEvents(id);
  if (!result.success) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Failed to load attendees.
      </div>
    );
  }

  const attendees = result.data ?? [];
  const subEvents = subEventResult?.success ? (subEventResult.data ?? []) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Attendees
          </h1>
          <p className="mt-1 text-muted-foreground">
            {attendees.length} registered
          </p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          {/* Online events don't have QR badges or check-in. */}
          {isOnline ? null : (
            <BulkBadgeExportDialog
              eventId={id}
              attendeeCount={attendees.length}
            />
          )}
          <RefreshButton />
        </div>
      </div>

      <AttendeesDataTable
        attendees={attendees}
        subEvents={subEvents}
        isOnline={isOnline}
      />
    </div>
  );
};

export default AttendeesListPage;
