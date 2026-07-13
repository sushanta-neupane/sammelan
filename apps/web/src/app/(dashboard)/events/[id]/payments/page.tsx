import { getEventPayments } from "@/action/event.action";
import { requireEventAccess } from "../_lib/event-access";
import PaymentsManager from "./_components/PaymentsManager";

export default async function EventPaymentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireEventAccess(id, {
    requiredPermission: "canManageRegistrations",
  });
  const response = await getEventPayments(id);
  const payments = response.success ? (response.data ?? []) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Payments
        </h1>
        <p className="mt-1 text-muted-foreground">
          Review paid registrations, pending attempts, and settle pay-at-event
          attendees.
        </p>
      </div>

      <PaymentsManager initialPayments={payments} />
    </div>
  );
}
