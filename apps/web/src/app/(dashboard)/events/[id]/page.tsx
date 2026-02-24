import { forYouEvents } from '@/lib/data/dashboardData';
import {
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  Share2Icon,
  BookmarkIcon,
  UsersIcon,
  StarIcon,
  VideoIcon,
  ChevronLeftIcon,
  TicketIcon,
  InfoIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = forYouEvents.find((e) => e.id === id);
  if (!event) {
    notFound();
  }

  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Top Navigation / Breadcrumb */}
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold text-sm transition-colors group"
        >
          <ChevronLeftIcon
            size={20}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back to Dashboard
        </Link>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 flex flex-col lg:flex-row gap-12">
        {/* Left Column: Content */}
        <div className="flex-1 space-y-10">
          {/* Hero Image */}
          <div className="relative aspect-[21/9] w-full overflow-hidden rounded-[2.5rem] shadow-2xl shadow-slate-200">
            <Image
              src={event.image}
              alt={event.title}
              fill
              className="object-cover"
              priority
            />
            {event.isOnline && (
              <div className="absolute top-6 left-6 flex items-center gap-2 px-4 py-2 bg-indigo-600/90 backdrop-blur-md text-white rounded-full text-xs font-bold uppercase tracking-wider shadow-lg border border-indigo-400/30">
                <VideoIcon size={16} fill="currentColor" />
                Online Event
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <span className="px-4 py-1.5 bg-rose-50 text-rose-600 rounded-full text-xs font-bold uppercase tracking-widest border border-rose-100">
                Trending
              </span>
              <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
                <StarIcon size={16} fill="currentColor" />
                {event.rating} Rating
              </div>
            </div>

            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter leading-[1.1]">
              {event.title}
            </h1>

            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-md bg-slate-100 relative shrink-0">
                  <Image
                    src={`https://i.pravatar.cc/100?u=${event.organizer}`}
                    alt={event.organizer}
                    fill
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Organized by
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {event.organizer}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <section className="space-y-6">
            <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3 pt-4 border-t border-slate-50">
              <InfoIcon size={24} className="text-[#6441FF]" />
              About this event
            </h3>
            <div className="prose prose-slate max-w-none">
              <p className="text-lg text-slate-600 leading-relaxed font-medium">
                Join us for an immersive experience focused on{' '}
                <strong>{event.title}</strong>. This event is designed for
                professionals and enthusiasts who want to dive deep into modern
                industry practices.
              </p>
              <p className="text-lg text-slate-600 leading-relaxed font-medium">
                We'll cover everything from the basics to advanced strategies,
                featuring live demonstrations, Q&A sessions, and high-value
                networking opportunities with over {event.attendees} like-minded
                individuals.
              </p>
            </div>
          </section>

          {/* Attendees */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                <UsersIcon size={24} className="text-[#6441FF]" />
                Attendees ({event.attendees})
              </h3>
              <button className="text-sm font-bold text-[#6441FF] hover:underline">
                See all
              </button>
            </div>
            <div className="flex -space-x-4">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className="w-12 h-12 rounded-full border-4 border-white bg-slate-100 overflow-hidden relative shadow-sm hover:z-10 transition-transform hover:scale-110 cursor-pointer"
                >
                  <Image
                    src={`https://i.pravatar.cc/100?u=user${i}${event.id}`}
                    alt="Attendee"
                    fill
                  />
                </div>
              ))}
              <div className="w-12 h-12 rounded-full border-4 border-white bg-[#E9E1FF] flex items-center justify-center text-[#6441FF] font-bold text-xs shadow-sm z-0">
                +{event.attendees - 10}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Sidebar / Ticket */}
        <aside className="w-full lg:w-[400px]">
          <div className="sticky top-28 space-y-6">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-xl shadow-slate-200/50 space-y-8">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0">
                    <CalendarIcon size={22} className="text-rose-500" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {event.date}
                    </p>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                      {event.time} IST
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0">
                    <MapPinIcon size={22} className="text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {event.isOnline
                        ? 'Online via Zoom'
                        : 'Radisson Blue, Pune'}
                    </p>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                      Kathmandu, NP
                    </p>
                  </div>
                </div>
              </div>

              <div className="h-px bg-slate-50" />

              <div className="space-y-4">
                <button className="w-full py-5 bg-[#212121] text-white rounded-2xl font-black text-lg hover:bg-black transition-all shadow-lg shadow-black/10 active:scale-95 flex items-center justify-center gap-3">
                  <TicketIcon size={24} />
                  Reserve a spot
                </button>
                <div className="flex gap-3">
                  <button className="flex-1 py-4 border border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                    <BookmarkIcon size={20} />
                    Save
                  </button>
                  <button className="px-5 py-4 border border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center">
                    <Share2Icon size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#FFF4E5] rounded-[2.5rem] p-8 border border-[#FFE7C7]/50">
              <p className="text-sm font-bold text-[#8C5E00] uppercase tracking-wider mb-2">
                Notice
              </p>
              <p className="text-base font-bold text-[#8C5E00] leading-snug">
                Tickets are selling fast! Only 12 spots remaining for this
                session.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
