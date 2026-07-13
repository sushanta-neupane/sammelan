"use client";

import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteEventAction } from "@/action/event.action";
import { Badge } from "@/components/ui/badge";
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
import type { EventType } from "@/lib/types/event.types";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "ongoing" | "draft" | "closed";
const PAGE_SIZE = 10;

function formatDateTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  })} (${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;
}

function getRowStatus(event: EventType): "ongoing" | "draft" | "closed" {
  const now = Date.now();
  const start = new Date(event.startAt).getTime();
  const end = new Date(event.endAt).getTime();
  const status = (event.status || "").toLowerCase();

  if (status === "draft") return "draft";
  if (status === "cancelled" || status === "completed") return "closed";
  if (!Number.isNaN(end) && end < now) return "closed";
  if (!Number.isNaN(start) && start <= now) return "ongoing";
  return status === "published" ? "ongoing" : "draft";
}

function StatusPill({ status }: { status: "ongoing" | "draft" | "closed" }) {
  const ui = {
    ongoing:
      "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
    draft: "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-50",
    closed: "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-50",
  }[status];

  const label =
    status === "ongoing" ? "Ongoing" : status === "draft" ? "Draft" : "Closed";

  return (
    <Badge variant="outline" className={cn("rounded-full px-4 py-1", ui)}>
      {label}
    </Badge>
  );
}

export default function MyEventsTable({ events }: { events: EventType[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      const rowStatus = getRowStatus(event);
      const matchesStatus =
        statusFilter === "all" ? true : rowStatus === statusFilter;
      const matchesQuery = q
        ? event.title.toLowerCase().includes(q) ||
          (event.location || "").toLowerCase().includes(q)
        : true;
      return matchesStatus && matchesQuery;
    });
  }, [events, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedEvents = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-200/70 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <h3 className="text-2xl font-black tracking-tight text-slate-900">
          Events
        </h3>

        <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center md:justify-end">
          <div className="relative w-full max-w-xl">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events..."
              className="h-11 rounded-full pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-600">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as StatusFilter)}
            >
              <SelectTrigger className="h-11 w-36 rounded-full border-slate-200 bg-white font-semibold text-slate-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="ongoing">Ongoing</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button asChild className="h-11 rounded-full font-semibold">
            <Link href="/dashboard/create">
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </Button>
        </div>
      </div>

      <div className="p-2 md:p-3">
        <Table className="[&_td]:py-5">
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span className="sr-only">Select</span>
              </TableHead>
              <TableHead>Event name</TableHead>
              <TableHead>Start date</TableHead>
              <TableHead>End date</TableHead>
              <TableHead className="text-center">Registered</TableHead>
              <TableHead className="text-center">Approved</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedEvents.map((event) => {
              const rowStatus = getRowStatus(event);
              const imageSrc =
                event.thumbnail || event.coverImage || "/placeholder-event.jpg";
              const registered =
                typeof event.attendees?.total === "number"
                  ? event.attendees.total
                  : "—";

              return (
                <TableRow key={event.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-primary accent-primary"
                      aria-label={`Select ${event.title}`}
                    />
                  </TableCell>

                  <TableCell className="min-w-[18rem]">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-9 w-9 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                        <Image
                          src={imageSrc}
                          alt={event.title}
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {event.title}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {event.location || "Online"}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="text-slate-600">
                    {formatDateTime(event.startAt)}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {formatDateTime(event.endAt)}
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="inline-flex min-w-10 justify-center rounded-md bg-slate-100 px-2 py-1 text-sm font-semibold text-slate-700">
                      {registered}
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="inline-flex min-w-14 justify-center rounded-md bg-slate-100 px-2 py-1 text-sm font-semibold text-slate-700">
                      —
                    </span>
                  </TableCell>

                  <TableCell>
                    <StatusPill status={rowStatus} />
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button asChild variant="ghost" size="icon-sm">
                        <Link
                          href={`/events/${event.id}/manage`}
                          aria-label="Edit event"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                      </Button>
                      <form action={deleteEventAction}>
                        <input type="hidden" name="id" value={event.id} />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Delete event"
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center text-slate-500">
            No events found.
          </div>
        ) : (
          <div className="flex flex-col gap-3 border-t border-slate-200/70 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6">
            <p className="text-sm text-slate-500">
              Showing {rangeStart}-{rangeEnd} of {filtered.length} events
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="text-sm font-medium text-slate-600">
                Page {safePage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
