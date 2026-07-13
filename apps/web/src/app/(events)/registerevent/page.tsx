import { CalendarIcon, MapPinIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { getTokenAction } from "@/action/auth.action";
import { getEventById } from "@/action/event.action";
import { getRegistrationWindowState } from "@/lib/registration-window";
import EventRegistrationForm from "./_components/EventRegistrationForm";

export default async function RegisterEventPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId: string }>;
}) {
  const { eventId } = await searchParams;

  const eventDetail = await getEventById(eventId);

  const token = await getTokenAction();
  if (!token) {
    redirect(`/login?redirect=/events/register?eventId=${eventId}`);
  }

  if (!eventDetail.success || !eventDetail.data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Event not found
      </div>
    );
  }

  const {
    title,
    startAt,
    endAt,
    location,
    isPaid,
    price,
    meta,
    registrationStartsAt,
    registrationEndsAt,
    questions = [],
    subEvents = [],
  } = eventDetail.data;

  const isOnline = meta?.eventType === "online";
  const effectiveSubEvents = isOnline ? [] : subEvents;
  const registrationWindow = getRegistrationWindowState({
    registrationStartsAt,
    registrationEndsAt,
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4  mt-10 lg:mt-20">
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-5 mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider  mb-1">
            Registering for
          </p>
          <h1 className="text-xl font-bold text-gray-900 mb-3">{title}</h1>

          <div className="flex flex-col gap-1.5 text-sm text-gray-500">
            <span className="flex items-center gap-2">
              <CalendarIcon size={14} className="text-gray-400" />
              {new Date(startAt).toLocaleString()} -{" "}
              {new Date(endAt).toLocaleString()}
            </span>

            <span className="flex items-center gap-2">
              <MapPinIcon size={14} className="text-gray-400" />
              {isOnline ? (meta?.platform ?? "Online event") : location}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-8">
          {!registrationWindow.isOpen ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-5">
              <h2 className="text-lg font-bold text-amber-950">
                {registrationWindow.reason === "ended"
                  ? "No longer available to register"
                  : "Registration is not open yet"}
              </h2>
              <p className="mt-2 text-sm text-amber-900">
                {registrationWindow.message}
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-bold text-gray-900 mb-1">
                Your details
              </h2>
              <p className="text-sm text-gray-500 mb-6">
                {isOnline
                  ? isPaid
                    ? "After payment, your joining link will be emailed to you."
                    : "Your joining link will be emailed to you after registration."
                  : "Fill in the form below to secure your spot."}
              </p>

              <EventRegistrationForm
                eventTitle={title}
                eventId={eventId}
                eventPrice={isPaid ? price : 0}
                questions={questions}
                subEvents={effectiveSubEvents}
                isOnline={isOnline}
                registrationStartsAt={registrationStartsAt}
                registrationEndsAt={registrationEndsAt}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
