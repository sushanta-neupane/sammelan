import { Suspense } from "react";
import { getFeaturedEvents, getPublishedEvents } from "@/action/event.action";
import EventsBrowseView from "@/components/events/EventsBrowseView";

const CARD_PAGE_SIZE = 10;

const EventsPage = async () => {
  const [publishedResponse, featuredResponse] = await Promise.all([
    getPublishedEvents({
      page: 1,
      limit: CARD_PAGE_SIZE,
    }),
    getFeaturedEvents({
      page: 1,
      limit: CARD_PAGE_SIZE,
    }),
  ]);
  const publishedEvents = publishedResponse.success
    ? (publishedResponse.data?.items ?? [])
    : [];
  const featuredEvents = featuredResponse.success
    ? (featuredResponse.data?.items ?? [])
    : [];

  return (
    <Suspense fallback={null}>
      <EventsBrowseView
        initialFeaturedEvents={featuredEvents}
        initialFeaturedPage={featuredResponse.data?.page ?? 1}
        initialFeaturedHasMore={featuredResponse.data?.hasMore ?? false}
        initialEvents={publishedEvents}
        initialPage={publishedResponse.data?.page ?? 1}
        initialHasMore={publishedResponse.data?.hasMore ?? false}
        cardPageSize={CARD_PAGE_SIZE}
      />
    </Suspense>
  );
};

export default EventsPage;
