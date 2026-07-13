"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import {
  type AdminEventRow,
  type AdminUserRow,
  setEventActiveAction,
  setUserActiveAction,
} from "@/action/admin.action";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/revenue";

const PAGE_SIZE = 10;

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const rolePill: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  organizer: "bg-violet-50 text-violet-700",
  user: "bg-slate-100 text-slate-600",
};

export default function AdminConsoleTabs({
  users,
  events,
  myId,
}: {
  users: AdminUserRow[];
  events: AdminEventRow[];
  myId: number | null;
}) {
  const [usersPage, setUsersPage] = useState(1);
  const [eventsPage, setEventsPage] = useState(1);

  const usersTotalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const eventsTotalPages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));

  const paginatedUsers = useMemo(
    () => users.slice((usersPage - 1) * PAGE_SIZE, usersPage * PAGE_SIZE),
    [users, usersPage],
  );
  const paginatedEvents = useMemo(
    () => events.slice((eventsPage - 1) * PAGE_SIZE, eventsPage * PAGE_SIZE),
    [events, eventsPage],
  );

  const userRangeStart =
    users.length === 0 ? 0 : (usersPage - 1) * PAGE_SIZE + 1;
  const userRangeEnd = Math.min(usersPage * PAGE_SIZE, users.length);
  const eventRangeStart =
    events.length === 0 ? 0 : (eventsPage - 1) * PAGE_SIZE + 1;
  const eventRangeEnd = Math.min(eventsPage * PAGE_SIZE, events.length);

  return (
    <Tabs defaultValue="users">
      <TabsList className="mb-4">
        <TabsTrigger value="users">Users</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
      </TabsList>

      {/* ── Users ── */}
      <TabsContent value="users">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Table header */}
          <div className="border-b border-slate-100 px-5 py-3.5">
            <p className="text-sm font-semibold text-foreground">Users</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Activate or deactivate user accounts.
            </p>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  User
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Role
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Status
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Created
                </th>
                <th className="px-5 py-2.5 text-right text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => {
                const isSelf = myId != null && user.id === myId;
                const nextActive = !user.isActive;
                return (
                  <tr
                    key={user.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="max-w-56 px-5 py-3">
                      <p className="truncate font-medium text-foreground">
                        {user.name || "Unnamed"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${rolePill[user.role] ?? rolePill.user}`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            user.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {user.isActive ? "Active" : "Banned"}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-500">
                          {user.isVerified ? "Verified" : "Unverified"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <form action={setUserActiveAction}>
                        <input type="hidden" name="id" value={user.id} />
                        <input
                          type="hidden"
                          name="isActive"
                          value={String(nextActive)}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant={user.isActive ? "destructive" : "outline"}
                          disabled={isSelf}
                          title={
                            isSelf
                              ? "You cannot deactivate yourself"
                              : undefined
                          }
                          className="h-7 px-3 text-xs"
                        >
                          {user.isActive ? "Ban" : "Unban"}
                        </Button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              {userRangeStart}–{userRangeEnd} of {users.length} users
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setUsersPage((c) => Math.max(1, c - 1))}
                disabled={usersPage <= 1}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs text-slate-500">
                {usersPage} / {usersTotalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setUsersPage((c) => Math.min(usersTotalPages, c + 1))
                }
                disabled={usersPage >= usersTotalPages}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </TabsContent>

      {/* ── Events ── */}
      <TabsContent value="events">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <p className="text-sm font-semibold text-foreground">Events</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Deactivate events to hide them from the platform.
            </p>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Event
                </th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Status
                </th>
                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Revenue
                </th>
                <th className="px-5 py-2.5 text-right text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedEvents.map(({ event, organizer, revenue }) => {
                const nextActive = !event.isActive;
                return (
                  <tr
                    key={event.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="max-w-72 px-5 py-3">
                      <p className="truncate font-medium text-foreground">
                        {event.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {organizer?.email
                          ? organizer.email
                          : `Organizer #${event.organizerId}`}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            event.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {event.isActive ? "Active" : "Banned"}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-slate-200 px-2.5 py-0.5 text-xs capitalize text-slate-500">
                          {event.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="font-semibold text-foreground">
                        {formatCurrency(revenue?.grossRevenue ?? 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Platform{" "}
                        {formatCurrency(revenue?.platformCommission ?? 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Net {formatCurrency(revenue?.netRevenue ?? 0)}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <form action={setEventActiveAction}>
                        <input type="hidden" name="id" value={event.id} />
                        <input
                          type="hidden"
                          name="isActive"
                          value={String(nextActive)}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant={event.isActive ? "destructive" : "outline"}
                          className="h-7 px-3 text-xs"
                        >
                          {event.isActive ? "Ban" : "Unban"}
                        </Button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              {eventRangeStart}–{eventRangeEnd} of {events.length} events
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setEventsPage((c) => Math.max(1, c - 1))}
                disabled={eventsPage <= 1}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs text-slate-500">
                {eventsPage} / {eventsTotalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setEventsPage((c) => Math.min(eventsTotalPages, c + 1))
                }
                disabled={eventsPage >= eventsTotalPages}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
