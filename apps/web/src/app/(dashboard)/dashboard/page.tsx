import { getUserProfile } from '@/action/profile.action';
import EventCard from '@/components/dashboard/EventCard';
import { forYouEvents } from '@/lib/data/dashboardData';
import { ChevronRightIcon, ClockIcon } from 'lucide-react';

const DashboardPage = async () => {
  const res = await getUserProfile();

  if (!res.success) {
    return (
      <div className="container mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-4 text-slate-900">Dashboard</h1>
        <p className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl">
          Failed to load user profile. Please try logging in again.
        </p>
      </div>
    );
  }

  const userName =
    res?.data?.user.name || res?.data?.user.email.split('@')[0] || 'User';

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-10">
      <div className="flex flex-col lg:flex-row gap-10">
        {/* Left Column: Profile Card & Quick Stats */}
        <aside className="w-full lg:w-[320px] shrink-0 space-y-6">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#E9E1FF] border border-[#D7C7FF] flex items-center justify-center text-2xl font-bold text-[#6441FF]">
                {userName[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-slate-900 truncate uppercase tracking-tight">
                  {userName}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  Kathmandu, NP
                </p>
              </div>
              <ChevronRightIcon size={20} className="text-slate-300" />
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm">
            <div className="flex items-center gap-6 border-b border-slate-50 pb-4">
              <button className="text-base font-bold text-slate-900 border-b-2 border-slate-900 pb-4 -mb-[18px]">
                Going
              </button>
              <button className="text-base font-bold text-slate-400 pb-4">
                Saved
              </button>
              <button className="text-base font-bold text-[#6441FF] ml-auto pb-4">
                See all
              </button>
            </div>

            <div className="py-12 flex flex-col items-center justify-center text-center">
              <p className="text-lg font-bold text-slate-800">
                Looks like you're free
              </p>
            </div>
          </div>
        </aside>

        {/* Right Column: Banner & Content */}
        <div className="flex-1 min-w-0">
          {/* Flash Sale Banner */}
          <div className="relative overflow-hidden bg-[#E9E1FF] rounded-[2.5rem] p-6 mb-12 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 text-center sm:text-left border border-[#D7C7FF]/50 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center leading-none">
                <span className="text-5xl font-black text-[#1F2428] tracking-tighter italic">
                  50%
                </span>
                <span className="text-sm font-bold text-[#1F2428] uppercase tracking-widest mt-1">
                  OFF
                </span>
              </div>
              <div className="w-px h-12 bg-[#D7C7FF] hidden sm:block" />
              <div className="space-y-1">
                <h4 className="text-xl font-black text-[#1F2428] tracking-tight">
                  Flash Sale: <span className="text-[#6441FF]">50% off</span>{' '}
                  all plans
                </h4>
                <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-slate-600">
                  <ClockIcon size={16} className="text-amber-500" />
                  <span>Ends in 59:37</span>
                </div>
              </div>
            </div>
          </div>

          <section>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
                For you
              </h2>
              <button className="text-sm font-bold text-[#6441FF] hover:underline uppercase tracking-wider">
                See all
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-12">
              {forYouEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
