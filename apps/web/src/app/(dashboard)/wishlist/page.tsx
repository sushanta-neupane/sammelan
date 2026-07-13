import { getWishlist } from "@/action/wishlist.action";
import InfiniteEventGrid from "@/components/events/InfiniteEventGrid";

const CARD_PAGE_SIZE = 10;
const DASHBOARD_COLUMNS =
  "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4";

const WishlistPage = async () => {
  const wishlistResponse = await getWishlist({
    page: 1,
    limit: CARD_PAGE_SIZE,
  });
  const wishlistEvents = wishlistResponse.success
    ? wishlistResponse.data?.items.map((item) => item.event) || []
    : [];

  return (
    <div className="px-4 md:px-8 py-10">
      <section className="mb-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your wishlist
          </h2>
        </div>
        <InfiniteEventGrid
          initialItems={wishlistEvents}
          initialPage={wishlistResponse.data?.page ?? 1}
          initialHasMore={wishlistResponse.data?.hasMore ?? false}
          endpoint="/api/lists/wishlist"
          limit={CARD_PAGE_SIZE}
          columnsClassName={DASHBOARD_COLUMNS}
          emptyTitle="Your wishlist is empty"
          emptyDescription="Tap the heart on any event to save it here for later."
          emptyIcon="heart"
          emptyCta={{ href: "/events", label: "Browse events" }}
        />
      </section>
    </div>
  );
};

export default WishlistPage;
