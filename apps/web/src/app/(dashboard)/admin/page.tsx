import {
  Banknote,
  CalendarCheck2,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { getAdminEvents, getAdminUsers } from "@/action/admin.action";
import { getUserProfile } from "@/action/profile.action";
import AdminConsoleTabs from "@/components/admin/AdminConsoleTabs";
import { formatCurrency } from "@/lib/revenue";

export default async function AdminPage() {
  const profileResponse = await getUserProfile();
  const me = profileResponse.success ? profileResponse.data : null;
  const role = me?.user.role ?? "user";

  if (role !== "admin") {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-8">
        <h1 className="font-display text-3xl font-bold text-foreground">
          Admin
        </h1>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-muted-foreground">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  const [usersResponse, eventsResponse] = await Promise.all([
    getAdminUsers(),
    getAdminEvents(),
  ]);

  const users =
    usersResponse.success && usersResponse.data ? usersResponse.data : [];
  const events =
    eventsResponse.success && eventsResponse.data ? eventsResponse.data : [];

  const activeUsers = users.filter((u) => u.isActive).length;
  const bannedUsers = users.filter((u) => !u.isActive).length;
  const activeEvents = events.filter((e) => e.event.isActive).length;
  const bannedEvents = events.filter((e) => !e.event.isActive).length;
  const platformRevenue = events.reduce(
    (sum, row) => sum + (row.revenue?.platformCommission ?? 0),
    0,
  );

  const myId = me?.user.id ?? null;

  const stats = [
    {
      label: "Total users",
      value: users.length,
      hint: `${activeUsers} active`,
      icon: Users,
    },
    {
      label: "Total events",
      value: events.length,
      hint: `${activeEvents} active`,
      icon: CalendarCheck2,
    },
    {
      label: "Banned users",
      value: bannedUsers,
      hint: bannedUsers > 0 ? "Needs review" : "All clear",
      icon: ShieldAlert,
      alert: bannedUsers > 0,
    },
    {
      label: "Platform revenue",
      value: formatCurrency(platformRevenue),
      hint: "Completed event payments",
      icon: Banknote,
    },
    {
      label: "Banned events",
      value: bannedEvents,
      hint: `${bannedEvents} inactive`,
      icon: XCircle,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage users and events. Deactivating a user disables access.
          </p>
        </div>
        <span className="mt-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
          Admin
        </span>
      </div>

      {/* Compact connected-cell stats */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="px-5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${stat.alert ? "text-rose-400" : "text-muted-foreground/60"}`}
                  />
                </div>
                <p
                  className={`mt-2 text-2xl font-bold ${stat.alert ? "text-rose-600" : "text-foreground"}`}
                >
                  {stat.value}
                </p>
                <p
                  className={`mt-0.5 text-xs ${stat.alert ? "text-rose-500" : "text-muted-foreground"}`}
                >
                  {stat.hint}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tables */}
      <AdminConsoleTabs users={users} events={events} myId={myId} />
    </div>
  );
}
