import { getCookiesUser } from "@/action/auth.action";
import { getFeaturedEvents, getPublishedEvents } from "@/action/event.action";
import Landing from "@/components/pages/Landing";
import { getCookies } from "@/lib/api";

export default async function Page() {
  const token = await getCookies();
  const isAuthenticated = !!token;
  const user = isAuthenticated ? await getCookiesUser() : null;
  const featuredResponse = await getFeaturedEvents({ page: 1, limit: 8 });
  const featuredEvents =
    featuredResponse.success && featuredResponse.data?.items?.length
      ? featuredResponse.data.items
      : [];

  const publishedResponse =
    featuredEvents.length === 0
      ? await getPublishedEvents({ page: 1, limit: 10 })
      : null;

  const popularEvents =
    featuredEvents.length > 0
      ? featuredEvents
      : publishedResponse?.success
        ? (publishedResponse.data?.items ?? [])
        : [];

  return (
    <Landing
      isAuthenticated={isAuthenticated}
      user={user ?? undefined}
      popularEvents={popularEvents}
    />
  );
}
