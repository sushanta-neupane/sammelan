"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { updateEventStatus } from "@/action/event.action";

type EventStatusControlProps = {
  eventId: string;
  status: string;
};

const STATUS_OPTIONS = ["draft", "published"] as const;

export default function EventStatusControl({
  eventId,
  status,
}: EventStatusControlProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (nextStatus: (typeof STATUS_OPTIONS)[number]) => {
    if (nextStatus === status) return;

    startTransition(async () => {
      const response = await updateEventStatus(eventId, {
        status: nextStatus,
      });

      if (!response.success) {
        toast.error(response.message ?? "Failed to update event status");
        return;
      }

      toast.success(
        nextStatus === "published"
          ? "Event published successfully"
          : "Event moved back to draft",
      );
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Publish status
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Change the event visibility directly from this overview.
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-border bg-background p-1">
        {STATUS_OPTIONS.map((option) => {
          const isActive = status === option;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleStatusChange(option)}
              disabled={isPending}
              className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {isPending && isActive
                ? option === "published"
                  ? "Publishing..."
                  : "Saving..."
                : option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
