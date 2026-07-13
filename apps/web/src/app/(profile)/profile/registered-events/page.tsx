import { getEventById, getMyRegistrations } from "@/action/event.action";
import InfiniteEventGrid from "@/components/events/InfiniteEventGrid";
import type { EventType } from "@/lib/types/event.types";

const CARD_PAGE_SIZE = 6;

const RegisteredEventsPage = async () => {
  const registrationsResponse = await getMyRegistrations();
  const registrations = registrationsResponse.success
    ? (registrationsResponse.data ?? [])
    : [];

  const uniqueEventIds = [
    ...new Set(registrations.map((item) => item.eventId)),
  ];
  const eventResponses = await Promise.all(
    uniqueEventIds.map((eventId) => getEventById(eventId)),
  );

  const registeredEvents = eventResponses
    .map((response) =>
      response.success && response.data ? response.data : null,
    )
    .filter((event): event is EventType => event !== null);

  return (
    <section className="mb-12">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Registered events
        </h2>
      </div>

      <InfiniteEventGrid
        initialItems={registeredEvents}
        initialPage={1}
        initialHasMore={false}
        endpoint="/api/lists/events?scope=published"
        limit={CARD_PAGE_SIZE}
        columnsClassName="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
        emptyTitle="No registrations yet"
        emptyDescription="Browse events and register — they'll show up here."
        emptyIcon="ticket"
        emptyCta={{ href: "/events", label: "Browse events" }}
      />
    </section>
  );
};

export default RegisteredEventsPage;
