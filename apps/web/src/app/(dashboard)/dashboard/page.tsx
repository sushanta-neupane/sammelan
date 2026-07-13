import {
  getEventById,
  getMyEvents,
  getMyRegistrations,
} from "@/action/event.action";
import InfiniteEventGrid from "@/components/events/InfiniteEventGrid";
import type { EventType } from "@/lib/types/event.types";

const CARD_PAGE_SIZE = 10;
const DASHBOARD_COLUMNS =
  "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4";

const DashboardPage = async () => {
  const [myEventResponse, registrationsResponse] = await Promise.all([
    getMyEvents({ page: 1, limit: CARD_PAGE_SIZE }),
    getMyRegistrations(),
  ]);

  const myEvents = myEventResponse.success
    ? myEventResponse.data?.items || []
    : [];

  const registrations = registrationsResponse.success
    ? (registrationsResponse.data ?? [])
    : [];
  const uniqueRegisteredEventIds = [
    ...new Set(registrations.map((item) => item.eventId)),
  ].slice(0, CARD_PAGE_SIZE);
  const registeredEventResponses = await Promise.all(
    uniqueRegisteredEventIds.map((eventId) => getEventById(eventId)),
  );
  const registeredEvents = registeredEventResponses
    .map((response) =>
      response.success && response.data ? response.data : null,
    )
    .filter((event): event is EventType => event !== null);

  return (
    <div className="px-4 md:px-8 py-10">
      <section className="mb-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your events
          </h2>
        </div>

        <InfiniteEventGrid
          initialItems={myEvents}
          initialPage={myEventResponse.data?.page ?? 1}
          initialHasMore={myEventResponse.data?.hasMore ?? false}
          endpoint="/api/lists/events?scope=my"
          limit={CARD_PAGE_SIZE}
          hrefPrefix="/events/"
          hrefSuffix="/manage"
          columnsClassName={DASHBOARD_COLUMNS}
          hideInterestedButton
          emptyTitle="No events yet"
          emptyDescription="Create your first event to start building your dashboard."
          emptyIcon="calendar-plus"
          emptyCta={{ href: "/dashboard/create", label: "Create event" }}
        />
      </section>

      <section className="mb-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My registrations
          </h2>
        </div>

        <InfiniteEventGrid
          initialItems={registeredEvents}
          initialPage={1}
          initialHasMore={false}
          endpoint="/api/lists/events?scope=published"
          limit={CARD_PAGE_SIZE}
          columnsClassName={DASHBOARD_COLUMNS}
          emptyTitle="No registrations yet"
          emptyDescription="Browse events and register — they'll show up here."
          emptyIcon="ticket"
          emptyCta={{ href: "/events", label: "Browse events" }}
        />
      </section>
    </div>
  );
};

export default DashboardPage;
