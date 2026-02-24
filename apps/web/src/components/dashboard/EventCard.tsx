import { BookmarkIcon, StarIcon, VideoIcon } from 'lucide-react';
import Image from 'next/image';

interface EventCardProps {
  event: {
    id: string;
    title: string;
    image: string;
    date: string;
    time: string;
    organizer: string;
    rating: number;
    attendees: number;
    isOnline: boolean;
  };
}

export default function EventCard({ event }: EventCardProps) {
  return (
    <div className="group cursor-pointer flex flex-col gap-4">
      {/* Image Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2rem]">
        <Image
          src={event.image}
          alt={event.title}
          fill
          className="object-cover"
        />

        {/* Bookmark Button */}
        <div className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full backdrop-blur-md transition-colors">
          <BookmarkIcon
            size={22}
            className="text-white fill-none"
            strokeWidth={2.5}
          />
        </div>

        {/* Top Badges if any (Optional based on design) */}
        {event.isOnline && (
          <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
            <VideoIcon size={12} />
            <span>Online</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col gap-1 px-1">
        <h3 className="text-[22px] font-bold text-slate-900 leading-[1.2] tracking-tight">
          {event.title}
        </h3>

        <div className="flex flex-col gap-0.5 mt-1">
          <div className="flex items-center gap-2 text-[15px] font-medium text-slate-500">
            <span>
              {event.date} • {event.time}
            </span>
            {event.isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-100 text-slate-900 rounded-full text-[11px] font-bold">
                <VideoIcon size={12} fill="currentColor" />
                Online
              </span>
            )}
          </div>

          <p className="text-[15px] text-slate-500 font-medium">
            by {event.organizer} • {event.rating}{' '}
            <StarIcon
              size={16}
              className="inline-block fill-pink-600 text-pink-600 -mt-1 ml-0.5"
            />
          </p>
        </div>

        <div className="flex items-center gap-3 mt-2">
          <div className="flex -space-x-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="size-9 rounded-full border-[3px] border-white bg-slate-200 overflow-hidden relative"
              >
                <Image
                  src={`https://i.pravatar.cc/100?u=${event.id}${i}`}
                  alt="Attendee"
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          <span className="text-base font-bold text-slate-800">
            {event.attendees} attendees
          </span>
        </div>
      </div>
    </div>
  );
}
