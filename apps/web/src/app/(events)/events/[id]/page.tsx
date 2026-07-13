import {
  CalendarIcon,
  ChevronLeftIcon,
  Download,
  MapPinIcon,
  ShareIcon,
  TagIcon,
  UsersIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllMyEvents,
  getEventById,
  getSubEventPassQrImageDataUrl,
  getTicketQrImageDataUrl,
} from "@/action/event.action";
import { getWishlist } from "@/action/wishlist.action";
import EventWishlistButton from "@/components/events/EventWishlistButton";
import { RichTextContent } from "@/components/ui/rich-text-content";
import { getCookies } from "@/lib/api";
import { getRegistrationWindowState } from "@/lib/registration-window";
import type { EventType } from "@/lib/types/event.types";
import PayNowWithEsewaButton from "./_components/PayNowWithEsewaButton";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

const PASS_STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  initiated: "Payment in progress",
  completed: "Paid",
  failed: "Payment failed",
  cancelled: "Cancelled",
  selected: "Reserved",
  active: "Ready to use",
  used: "Already used",
  expired: "Expired",
};

const formatPassStatus = (status?: string | null) => {
  if (!status) return "Pending";
  return (
    PASS_STATUS_LABELS[status] ??
    status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
};

const formatSubEventType = (type: string) =>
  type.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const getOrganizerLabel = (event: EventType) =>
  event.organizer?.name?.trim() ||
  event.organizer?.email ||
  `Organizer #${event.organizerId}`;

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const response = await getEventById(id);

  const myEventResponse = await getAllMyEvents();
  const myEvents = myEventResponse.success ? myEventResponse.data || [] : [];
  const myEventsIds = myEvents.map((event) => event.id);

  if (!response.success || !response.data) {
    notFound();
  }

  const event: EventType = response.data;
  const avatars = event.attendees;
  const startDate = formatDate(event.startAt);
  const startTime = formatTime(event.startAt);
  const endTime = formatTime(event.endAt);
  const myRegistration = event.currentUserRegistration;
  const isOnlineEvent = event.meta?.eventType === "online";
  // Online events don't have QR tickets — skip the QR fetch entirely.
  const ticketQrImage =
    !isOnlineEvent && myRegistration?.ticket?.id
      ? await getTicketQrImageDataUrl(myRegistration.ticket.id)
      : null;
  const subEventPassQrImages = await Promise.all(
    myRegistration?.subEvents.map(async (item) => {
      if (!item.pass?.id) return { id: item.id, image: null };
      const image = await getSubEventPassQrImageDataUrl(item.pass.id);
      return { id: item.id, image };
    }) ?? [],
  );
  const subEventPassQrImagesById = new Map(
    subEventPassQrImages.map((entry) => [entry.id, entry.image]),
  );
  const isOwner = myEventsIds.includes(event.id);
  const isPaid = event.isPaid && event.price > 0;
  const locationLabel = isOnlineEvent
    ? event.meta?.platform
      ? `Online · ${event.meta.platform}`
      : "Online event"
    : event.location || "Online event";
  const organizerLabel = getOrganizerLabel(event);
  const onlinePaymentPending =
    isOnlineEvent &&
    myRegistration?.payment?.status &&
    myRegistration.payment.status !== "completed";
  const onlineLinkReady =
    isOnlineEvent &&
    Boolean(myRegistration) &&
    (!isPaid || myRegistration?.payment?.status === "completed");
  const registrationWindow = getRegistrationWindowState(event);

  // Seed the wishlist heart from the user's saved entries so the state
  // survives a page reload.
  const token = await getCookies();
  let isWishlisted = false;
  if (token) {
    const wishlistResponse = await getWishlist({ page: 1, limit: 200 });
    if (wishlistResponse.success && wishlistResponse.data?.items) {
      isWishlisted = wishlistResponse.data.items.some(
        (entry) => entry.eventId === event.id,
      );
    }
  }

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-5xl px-4 pt-24 pb-6 sm:px-6 lg:px-8 lg:pt-28 lg:pb-10">
        {/* Back link */}
        <Link
          href="/events"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeftIcon size={16} />
          Back to events
        </Link>

        {/* Hero image */}
        <div
          className="relative w-full overflow-hidden rounded-3xl bg-muted"
          style={{ aspectRatio: "16/7" }}
        >
          <Image
            src={event.coverImage || event.thumbnail || "/avatar.png"}
            alt={event.title}
            fill
            sizes="(min-width: 1024px) 64rem, 100vw"
            className="object-cover"
            priority
          />
        </div>

        {/* Title */}
        <h1 className="mt-8 font-display text-3xl font-bold leading-tight tracking-[-0.01em] text-foreground sm:text-4xl">
          {event.title}
        </h1>

        {/* Host row + CTA */}
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Image
              src={
                event.organizer?.avatarUrl ||
                event.thumbnail ||
                event.coverImage ||
                "/avatar.png"
              }
              alt={`${organizerLabel} profile`}
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover ring-1 ring-border"
            />
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Created by
              </p>
              <p className="text-sm font-semibold text-foreground">
                {organizerLabel}
              </p>
              {event.organizer?.email ? (
                <p className="text-xs text-muted-foreground">
                  {event.organizer.email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwner ? (
              <Link
                href={`/events/${event.id}/manage`}
                className="inline-flex items-center justify-center rounded-full bg-foreground px-7 py-3 text-sm font-bold text-background transition-all hover:bg-foreground/90 active:scale-[0.98]"
              >
                Manage
              </Link>
            ) : event.currentUserRegistration ? (
              <div className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-muted px-7 py-3 text-sm font-bold text-muted-foreground">
                Registered
              </div>
            ) : !registrationWindow.isOpen ? (
              <div className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-muted px-7 py-3 text-sm font-bold text-muted-foreground">
                {registrationWindow.reason === "ended"
                  ? "Registration closed"
                  : "Registration not open"}
              </div>
            ) : (
              <Link
                href={`/registerevent?eventId=${event.id}&title=${encodeURIComponent(
                  event.title,
                )}`}
                className="inline-flex items-center justify-center rounded-full bg-primary px-7 py-3 text-sm font-bold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Register
              </Link>
            )}
            <EventWishlistButton
              eventId={event.id}
              eventTitle={event.title}
              initialIsWishlisted={isWishlisted}
              variant="inline"
            />
            <button
              type="button"
              aria-label="Share event"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
            >
              <ShareIcon size={16} />
            </button>
          </div>
        </div>

        {/* Stacked meta rows */}
        <div className="mt-6 flex flex-col gap-2.5 border-y border-border py-4 text-sm">
          <div className="flex items-start gap-2.5 text-foreground">
            <CalendarIcon
              size={16}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <p className="min-w-0">
              <span className="font-medium">{startDate}</span>
              <span className="text-muted-foreground">
                {" · "}
                {startTime} – {endTime}
              </span>
            </p>
          </div>

          <div className="flex items-start gap-2.5 text-foreground">
            <MapPinIcon
              size={16}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <p className="min-w-0 wrap-break-word">
              <span className="font-medium">{locationLabel}</span>
              {event.location ? (
                <>
                  {" "}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap text-primary hover:underline"
                  >
                    · Map
                  </a>
                </>
              ) : null}
            </p>
          </div>

          <div className="flex items-start gap-2.5 text-foreground">
            <TagIcon
              size={16}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <p className="min-w-0">
              <span className="font-medium">
                {isPaid ? `Rs ${event.price}` : "Free"}
              </span>
              <span className="text-muted-foreground">
                {" · "}
                <UsersIcon size={12} className="inline align-[-1px]" /> Open to
                everyone
              </span>
            </p>
          </div>
        </div>

        {event.currentUserRegistration && !isOwner && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            <span className="text-sm font-medium text-green-700">
              You&rsquo;re registered for this event
            </span>
          </div>
        )}

        {/* Details */}
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-foreground">
            Details
          </h2>
          <div className="mt-3 h-px w-12 bg-primary" />
          <RichTextContent
            content={event.description}
            className="mt-5 text-[15px] leading-relaxed text-foreground/80"
          />
        </section>

        {/* Your passes */}
        {myRegistration && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">
              {isOnlineEvent ? "Your joining details" : "Your passes"}
            </h2>
            <div className="mt-3 h-px w-12 bg-primary" />
            <div className="mt-5 space-y-3">
              {isOnlineEvent ? (
                <div className="rounded-2xl border border-border bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">
                        {event.meta?.platform
                          ? `${event.meta.platform} link`
                          : "Joining link"}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {onlineLinkReady
                          ? "We emailed your joining link. Check your inbox close to the event time."
                          : onlinePaymentPending
                            ? "Complete the payment to receive your joining link by email."
                            : "Your joining link will be emailed shortly."}
                      </p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                      {onlineLinkReady
                        ? "Sent"
                        : onlinePaymentPending
                          ? "Awaiting payment"
                          : formatPassStatus(myRegistration.status)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-border bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">
                        Main event ticket
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {myRegistration.ticket?.ticketCode ??
                          "Your ticket will appear here once your registration is confirmed"}
                      </p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                      {formatPassStatus(
                        myRegistration.ticket?.checkInStatus ??
                          myRegistration.status,
                      )}
                    </span>
                  </div>
                  {ticketQrImage ? (
                    <div className="mt-4 rounded-2xl border border-border bg-muted/50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-foreground">
                          Your QR code
                        </p>
                        <a
                          href={ticketQrImage}
                          download={`ticket-${event.slug ?? event.id}.png`}
                          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      </div>
                      <Image
                        src={ticketQrImage}
                        alt="Ticket QR code"
                        width={240}
                        height={240}
                        className="mx-auto w-full max-w-60 rounded-xl bg-white p-3"
                      />
                    </div>
                  ) : null}
                </div>
              )}

              {myRegistration.payment ? (
                <div className="rounded-2xl border border-border bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">Payment</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {myRegistration.payment.method === "esewa"
                          ? "eSewa"
                          : "Pay at event"}{" "}
                        • Rs {myRegistration.payment.amount}
                      </p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                      {formatPassStatus(myRegistration.payment.status)}
                    </span>
                  </div>
                  {!isOnlineEvent &&
                  myRegistration.payment.method === "pay_at_event" &&
                  myRegistration.payment.status === "pending" ? (
                    <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                      <p className="text-sm text-emerald-900">
                        You chose to pay at the event. If you want, you can
                        complete the payment now with eSewa instead.
                      </p>
                      <div className="mt-3">
                        <PayNowWithEsewaButton eventId={event.id} />
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {!isOnlineEvent &&
                myRegistration.subEvents.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-border bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">
                          {item.subEvent.title}
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {formatSubEventType(item.subEvent.type)} •{" "}
                          {item.pass?.code ??
                            "Your pass will appear here once it is ready"}
                        </p>
                      </div>
                      <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                        {formatPassStatus(item.pass?.status ?? item.status)}
                      </span>
                    </div>
                    {item.pass?.id && subEventPassQrImagesById.get(item.id) ? (
                      <a
                        href={
                          subEventPassQrImagesById.get(item.id) ?? undefined
                        }
                        download={`pass-${item.subEvent.title
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/(^-|-$)/g, "")}.png`}
                        className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    ) : null}
                    {item.pass?.qrToken && (
                      <p className="mt-3 break-all rounded-xl bg-muted/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        {item.pass.qrToken}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Attendees */}
        {avatars.total > 0 ? (
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">
              Attendees
            </h2>
            <div className="mt-3 h-px w-12 bg-primary" />
            <div className="mt-5 flex items-center">
              <div className="flex -space-x-2">
                {avatars.firstThree.map((avatar) => (
                  <div
                    key={avatar.name}
                    className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-background"
                  >
                    <Image
                      src={avatar.avatarUrl ?? "/avatar.png"}
                      height={40}
                      width={40}
                      alt={avatar.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
              <span className="ml-4 text-sm font-medium text-muted-foreground">
                {avatars.total === 1
                  ? "is going"
                  : avatars.total <= 3
                    ? "are going"
                    : `and ${avatars.total - 3} ${avatars.total - 3 === 1 ? "other is" : "others are"} going`}
              </span>
            </div>

            {isOwner && (
              <Link
                href={`/events/${id}/attendee`}
                className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
              >
                See all attendees
              </Link>
            )}
          </section>
        ) : null}

        {/* Related topics */}
        {event.meta?.tags && event.meta.tags.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">
              Related topics
            </h2>
            <div className="mt-3 h-px w-12 bg-primary" />
            <div className="mt-5 flex flex-wrap gap-2">
              {event.meta.tags.map((tag) => (
                <span
                  key={tag}
                  className="cursor-pointer rounded-full border border-border bg-white px-4 py-1.5 text-sm font-medium text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
