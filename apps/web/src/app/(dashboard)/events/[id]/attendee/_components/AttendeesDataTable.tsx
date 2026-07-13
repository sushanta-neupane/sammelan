"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type PaginationState,
  useReactTable,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  assignSubEventsToRegistration,
  getRegistrationSubEvents,
} from "@/action/event.action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";

type AttendeesDataTableProps = {
  attendees: AttendeeType[];
  subEvents: SubEventType[];
  isOnline?: boolean;
};

type DraftItem = { enabled: boolean };

type AttendeeRow = {
  id: string;
  ticketNo: string;
  name: string;
  email: string;
  status: string;
  scanAt: string;
  scanType: string;
  avatarUrl?: string;
  subEventCount: number;
  subEventScanCount: number;
  subEventLastScannedAt: string;
};

const STATUS_CLASSES: Record<string, string> = {
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
  cancelled: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
  checked_in: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
};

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

const formatLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// ── Sub-event assignment dialog ──────────────────────────────────────────────

function SubEventAssignmentDialog({
  attendee,
  subEvents,
  open,
  onOpenChange,
  onSaved,
}: {
  attendee: AttendeeType | null;
  subEvents: SubEventType[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (registrationId: string, subEventCount: number) => void;
}) {
  const [assigned, setAssigned] = useState<RegistrationSubEvent[]>([]);
  const [draft, setDraft] = useState<Record<string, DraftItem>>({});
  const [isLoading, startLoadingTransition] = useTransition();
  const [isSaving, startSavingTransition] = useTransition();

  useEffect(() => {
    if (!open || !attendee) return;
    startLoadingTransition(async () => {
      const response = await getRegistrationSubEvents(attendee.id);
      if (!response.success) {
        toast.error(response.message ?? "Failed to load sub-events");
        return;
      }
      const nextAssigned = response.data ?? [];
      setAssigned(nextAssigned);
      setDraft(
        Object.fromEntries(
          subEvents.map((se) => {
            const existing = nextAssigned.find((i) => i.subEventId === se.id);
            return [
              se.id as string,
              {
                enabled: Boolean(existing) && existing?.status !== "cancelled",
              },
            ];
          }),
        ),
      );
    });
  }, [attendee, open, subEvents]);

  const handleSave = () => {
    if (!attendee) return;
    const existingMap = new Map(assigned.map((i) => [i.subEventId, i]));
    const items = subEvents
      .map((se) => {
        const d = draft[se.id as string];
        const existing = existingMap.get(se.id as string);
        if (!d?.enabled && !existing) return null;
        return {
          subEventId: se.id as string,
          quantity: 1,
          status: (d?.enabled
            ? "confirmed"
            : "cancelled") as RegistrationSubEventStatus,
        };
      })
      .filter((i) => i !== null);

    startSavingTransition(async () => {
      const response = await assignSubEventsToRegistration(attendee.id, {
        items,
      });
      if (!response.success) {
        toast.error(response.message ?? "Failed to update sub-events");
        return;
      }
      const nextAssigned = response.data ?? [];
      setAssigned(nextAssigned);
      setDraft(
        Object.fromEntries(
          subEvents.map((se) => {
            const existing = nextAssigned.find((i) => i.subEventId === se.id);
            return [
              se.id as string,
              {
                enabled: Boolean(existing) && existing?.status !== "cancelled",
              },
            ];
          }),
        ),
      );
      const nextCount = nextAssigned.filter(
        (i) => i.status !== "cancelled",
      ).length;
      onSaved(attendee.id, nextCount);
      toast.success("Sub-events updated");
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Manage sub-events</DialogTitle>
          <DialogDescription>
            {attendee ? (
              <>
                Assign sub-events for{" "}
                <span className="font-medium text-foreground">
                  {attendee.userName}
                </span>
                .
              </>
            ) : (
              "Assign sub-events for this attendee."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-auto px-6 py-5">
          {subEvents.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No sub-events created yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Add
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Sub-event
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    QR mode
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Scan history
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subEvents.map((se) => {
                  const item = draft[se.id as string] ?? { enabled: false };
                  return (
                    <TableRow key={se.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [se.id as string]: {
                                ...item,
                                enabled: e.target.checked,
                              },
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground">
                          {se.title}
                        </p>
                        {se.description ? (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {se.description}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatLabel(se.scanMode)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {(() => {
                          const assignedItem = assigned.find(
                            (i) => i.subEventId === se.id,
                          );
                          const scanCount = assignedItem?.pass?.scanCount ?? 0;
                          return (
                            <div className="space-y-0.5">
                              <span className="font-medium text-foreground">
                                {scanCount} scan{scanCount === 1 ? "" : "s"}
                              </span>
                              <p className="text-xs text-muted-foreground">
                                {formatDateTime(
                                  assignedItem?.pass?.lastScannedAt,
                                )}
                              </p>
                            </div>
                          );
                        })()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        <DialogFooter className="border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={
              !attendee || isLoading || isSaving || subEvents.length === 0
            }
          >
            {isSaving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main table ───────────────────────────────────────────────────────────────

export default function AttendeesDataTable({
  attendees,
  subEvents,
  isOnline = false,
}: AttendeesDataTableProps) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 15,
  });
  const [selectedAttendeeId, setSelectedAttendeeId] = useState<string | null>(
    null,
  );
  const [localAttendees, setLocalAttendees] = useState(attendees);

  useEffect(() => {
    setLocalAttendees(attendees);
  }, [attendees]);

  const selectedAttendee =
    localAttendees.find((a) => a.id === selectedAttendeeId) ?? null;

  const data = useMemo<AttendeeRow[]>(
    () =>
      localAttendees.map((a) => ({
        id: a.id,
        ticketNo: a.ticket?.ticketCode ?? "—",
        name: a.userName ?? "Unknown",
        email: a.userEmail,
        status: a.status,
        scanAt: formatDateTime(a.ticket?.checkedInAt ?? null),
        scanType: "Main event",
        avatarUrl: a.avatarUrl,
        subEventCount: a.subEventCount ?? 0,
        subEventScanCount: a.subEventScanCount ?? 0,
        subEventLastScannedAt: formatDateTime(a.subEventLastScannedAt ?? null),
      })),
    [localAttendees],
  );

  const columns = useMemo<ColumnDef<AttendeeRow>[]>(() => {
    const base: ColumnDef<AttendeeRow>[] = [];

    // Ticket code only exists for offline events.
    if (!isOnline) {
      base.push({
        accessorKey: "ticketNo",
        header: "Ticket",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-slate-400">
            {row.original.ticketNo}
          </span>
        ),
      });
    }

    base.push(
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            {row.original.avatarUrl ? (
              <Image
                src={row.original.avatarUrl}
                alt={row.original.name}
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                {row.original.name[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <span className="text-sm font-medium text-foreground">
              {row.original.name}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.email}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize",
              STATUS_CLASSES[row.original.status] ??
                "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
            )}
          >
            {row.original.status.replace(/_/g, " ")}
          </span>
        ),
      },
    );

    // Scan / add-on columns are physical-only.
    if (!isOnline) {
      base.push(
        {
          accessorKey: "scanAt",
          header: "Scanned at",
          cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
              {row.original.scanAt}
            </span>
          ),
        },
        {
          accessorKey: "scanType",
          header: "Type",
          cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
              {row.original.scanType}
            </span>
          ),
        },
        {
          accessorKey: "subEventCount",
          header: "Add-ons",
          cell: ({ row }) => (
            <button
              type="button"
              onClick={() => setSelectedAttendeeId(row.original.id)}
              className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/40"
            >
              {row.original.subEventCount} included
            </button>
          ),
        },
        {
          accessorKey: "subEventScanCount",
          header: "Sub-event scans",
          cell: ({ row }) => (
            <div className="space-y-0.5 text-sm">
              <span className="font-medium text-foreground">
                {row.original.subEventScanCount}
              </span>
              <p className="text-xs text-muted-foreground">
                {row.original.subEventLastScannedAt}
              </p>
            </div>
          ),
        },
      );
    }

    return base;
  }, [isOnline]);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, pagination },
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: (row, _col, filterValue) => {
      const q = String(filterValue).toLowerCase().trim();
      if (!q) return true;
      return [
        row.original.ticketNo,
        row.original.name,
        row.original.email,
        row.original.status,
        row.original.scanType,
        String(row.original.subEventCount),
        String(row.original.subEventScanCount),
      ].some((v) => v.toLowerCase().includes(q));
    },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.getState().pagination;
  const rangeStart = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredCount);

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search by name, email or ticket…"
              className="h-8 w-64 rounded-lg pl-8 text-sm shadow-none"
            />
          </div>
          <span className="text-xs text-slate-400">
            {filteredCount} {filteredCount === 1 ? "attendee" : "attendees"}
          </span>
        </div>

        {/* Table */}
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow
                key={hg.id}
                className="border-b border-border bg-muted/40 hover:bg-muted/40"
              >
                {hg.headers.map((h) => (
                  <TableHead
                    key={h.id}
                    className="py-2.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400"
                  >
                    {h.isPlaceholder
                      ? null
                      : flexRender(h.column.columnDef.header, h.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="border-b border-border last:border-0 hover:bg-muted/30"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-14 text-center text-sm text-muted-foreground"
                >
                  No attendees found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => table.setPageSize(Number(val))}
            >
              <SelectTrigger className="h-7 w-16 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 15, 20, 30].map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              {rangeStart}–{rangeEnd} of {filteredCount}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted/40 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted/40 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <SubEventAssignmentDialog
        attendee={selectedAttendee}
        subEvents={subEvents}
        open={Boolean(selectedAttendeeId)}
        onOpenChange={(o) => {
          if (!o) setSelectedAttendeeId(null);
        }}
        onSaved={(id, count) => {
          setLocalAttendees((prev) =>
            prev.map((a) => (a.id === id ? { ...a, subEventCount: count } : a)),
          );
        }}
      />
    </>
  );
}
