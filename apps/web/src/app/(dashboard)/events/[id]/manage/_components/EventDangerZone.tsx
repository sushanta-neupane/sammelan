"use client";

import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteEvent } from "@/action/event.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type EventDangerZoneProps = {
  eventId: string;
  eventTitle: string;
};

export default function EventDangerZone({
  eventId,
  eventTitle,
}: EventDangerZoneProps) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [isPending, startTransition] = useTransition();

  const normalizedTitle = useMemo(() => eventTitle.trim(), [eventTitle]);
  const canDelete = confirmation.trim() === normalizedTitle;

  const handleDelete = () => {
    if (!canDelete) {
      toast.error("Type the exact event title before deleting");
      return;
    }

    startTransition(async () => {
      const response = await deleteEvent(eventId);

      if (!response.success) {
        toast.error(response.message ?? "Failed to delete event");
        return;
      }

      toast.success("Event deleted successfully");
      router.replace("/dashboard");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      {/* Section label */}
      <div className="flex items-center gap-2">
        <TriangleAlert className="h-4 w-4 text-rose-500" />
        <p className="text-sm font-semibold text-rose-600">Danger zone</p>
      </div>

      {/* Action card */}
      <div className="overflow-hidden rounded-xl border border-rose-200 bg-white shadow-sm">
        {/* Red top strip */}
        <div className="h-1 w-full bg-linear-to-r from-rose-500 to-rose-400" />

        <div className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            {/* Info */}
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">
                Delete event
              </h2>
              <p className="max-w-lg text-sm leading-6 text-muted-foreground">
                Permanently removes the event, all registrations, attendees, and
                sub-events from your workspace. This cannot be undone.
              </p>
            </div>
          </div>

          {/* Confirmation */}
          <div className="mt-5 space-y-3 rounded-lg border border-rose-100 bg-rose-50/50 p-4">
            <p className="text-sm text-slate-600">
              To confirm, type{" "}
              <span className="font-semibold text-foreground">
                {eventTitle}
              </span>{" "}
              below.
            </p>
            <Input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="Type the event title to confirm"
              className="bg-white border-rose-200 focus-visible:ring-rose-300 focus-visible:ring-offset-0"
            />
            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-xs text-muted-foreground">
                This action is irreversible and cannot be recovered.
              </p>
              <Button
                type="button"
                onClick={handleDelete}
                disabled={!canDelete || isPending}
                size="sm"
                className="bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300"
              >
                {isPending ? "Deleting…" : "Delete event"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
