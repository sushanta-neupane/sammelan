"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  assignSubEventsToRegistration,
  getRegistrationSubEvents,
} from "@/action/event.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  AttendeeType,
  RegistrationSubEvent,
  RegistrationSubEventStatus,
  SubEventType,
} from "@/lib/types/event.types";

type Props = {
  attendees: AttendeeType[];
  subEvents: SubEventType[];
};

type DraftItem = {
  enabled: boolean;
  quantity: number;
  status: RegistrationSubEventStatus;
};

const statusOptions: RegistrationSubEventStatus[] = [
  "confirmed",
  "selected",
  "cancelled",
  "used",
];

export default function RegistrationSubEventManager({
  attendees,
  subEvents,
}: Props) {
  const [selectedRegistrationId, setSelectedRegistrationId] = useState(
    attendees[0]?.id ?? "",
  );
  const [assigned, setAssigned] = useState<RegistrationSubEvent[]>([]);
  const [draft, setDraft] = useState<Record<string, DraftItem>>({});
  const [isPending, startTransition] = useTransition();

  const selectedAttendee = useMemo(
    () => attendees.find((attendee) => attendee.id === selectedRegistrationId),
    [attendees, selectedRegistrationId],
  );

  useEffect(() => {
    if (!selectedRegistrationId) return;

    startTransition(async () => {
      const response = await getRegistrationSubEvents(selectedRegistrationId);
      if (!response.success) {
        toast.error(response.message ?? "Failed to load assigned sub-events");
        return;
      }

      const items = response.data ?? [];
      setAssigned(items);

      const nextDraft = Object.fromEntries(
        subEvents.map((subEvent) => {
          const existing = items.find(
            (item) => item.subEventId === subEvent.id,
          );
          return [
            subEvent.id as string,
            {
              enabled: Boolean(existing) && existing?.status !== "cancelled",
              quantity: existing?.quantity ?? 1,
              status: existing?.status ?? "confirmed",
            },
          ];
        }),
      );

      setDraft(nextDraft);
    });
  }, [selectedRegistrationId, subEvents]);

  const handleSave = () => {
    if (!selectedRegistrationId) return;

    const existingBySubEventId = new Map(
      assigned.map((item) => [item.subEventId, item]),
    );

    const items = subEvents
      .map((subEvent) => {
        const currentDraft = draft[subEvent.id as string];
        const existing = existingBySubEventId.get(subEvent.id as string);

        if (!currentDraft?.enabled && !existing) {
          return null;
        }

        return {
          subEventId: subEvent.id as string,
          quantity: currentDraft?.quantity ?? existing?.quantity ?? 1,
          status: currentDraft?.enabled
            ? currentDraft.status
            : ("cancelled" as RegistrationSubEventStatus),
        };
      })
      .filter((item) => item !== null);

    if (items.length === 0) {
      toast.error("Select at least one sub-event to assign");
      return;
    }

    startTransition(async () => {
      const response = await assignSubEventsToRegistration(
        selectedRegistrationId,
        {
          items,
        },
      );

      if (!response.success) {
        toast.error(response.message ?? "Failed to save sub-event assignments");
        return;
      }

      const nextAssigned = response.data ?? [];
      setAssigned(nextAssigned);

      const nextDraft = Object.fromEntries(
        subEvents.map((subEvent) => {
          const existing = nextAssigned.find(
            (item) => item.subEventId === subEvent.id,
          );
          return [
            subEvent.id as string,
            {
              enabled: Boolean(existing) && existing?.status !== "cancelled",
              quantity: existing?.quantity ?? 1,
              status: existing?.status ?? "confirmed",
            },
          ];
        }),
      );

      setDraft(nextDraft);
      toast.success("Sub-event assignments updated");
    });
  };

  if (subEvents.length === 0) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 px-5 py-8 text-sm text-muted-foreground">
        Create sub-events first, then assign them to attendees here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-border bg-background shadow-sm">
      <div className="border-b border-border px-6 py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Sub-event assignments
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Assign and edit attendee access for sub-events in table view.
            </p>
          </div>

          <div className="flex min-w-[280px] flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Selected attendee
            </span>
            <Select
              value={selectedRegistrationId}
              onValueChange={setSelectedRegistrationId}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {attendees.map((attendee) => (
                  <SelectItem key={attendee.id} value={attendee.id ?? ""}>
                    {attendee.userName} ({attendee.userEmail})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedAttendee ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Editing assignments for{" "}
            <span className="font-medium text-foreground">
              {selectedAttendee.userName}
            </span>
            .
          </p>
        ) : null}
      </div>

      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow className="hover:bg-transparent">
            <TableHead>Assign</TableHead>
            <TableHead>Sub-event</TableHead>
            <TableHead>QR mode</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Pass code</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {subEvents.map((subEvent) => {
            const item = draft[subEvent.id as string] ?? {
              enabled: false,
              quantity: 1,
              status: "confirmed" as RegistrationSubEventStatus,
            };
            const assignedItem = assigned.find(
              (entry) => entry.subEventId === subEvent.id,
            );

            return (
              <TableRow key={subEvent.id}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [subEvent.id as string]: {
                          ...item,
                          enabled: event.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-primary"
                  />
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div>
                    <p className="font-medium text-foreground">
                      {subEvent.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {subEvent.description || "No subtitle"}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="capitalize text-muted-foreground">
                  {subEvent.scanMode.replace("_", " ")}
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    min={1}
                    max={subEvent.maxPerRegistration}
                    value={item.quantity}
                    disabled={!item.enabled}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [subEvent.id as string]: {
                          ...item,
                          quantity: Number(event.target.value) || 1,
                        },
                      }))
                    }
                    className="h-9 w-24 rounded-lg shadow-none"
                  />
                </TableCell>
                <TableCell>
                  <Select
                    value={item.status}
                    disabled={!item.enabled}
                    onValueChange={(val) =>
                      setDraft((current) => ({
                        ...current,
                        [subEvent.id as string]: {
                          ...item,
                          status: val as RegistrationSubEventStatus,
                        },
                      }))
                    }
                  >
                    <SelectTrigger className="h-9 min-w-30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {assignedItem?.pass?.code ?? "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between border-t border-border px-6 py-4">
        <div className="text-sm text-muted-foreground">
          {assigned.length} saved assignment{assigned.length === 1 ? "" : "s"}
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={isPending || !selectedRegistrationId}
          className="rounded-xl px-4"
        >
          {isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
