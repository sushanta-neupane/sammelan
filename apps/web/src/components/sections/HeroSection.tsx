import { ChevronRightIcon, SparklesIcon, TicketIcon } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative flex flex-col items-center justify-center text-center pt-20 pb-20 overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_var(--color-indigo-500)_0%,_transparent_70%)] opacity-[0.03] pointer-events-none" />

      <a
        href="#"
        className="inline-flex items-center gap-2 rounded-full p-1 pr-4 mb-8 text-sm font-medium text-indigo-600 bg-indigo-50/50 border border-indigo-100/50 backdrop-blur-sm hover:bg-indigo-100/50 transition-all duration-300"
      >
        <span className="bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider">
          NEW
        </span>
        <span className="flex items-center gap-1">
          AI-Powered Attendee Insights available now
          <ChevronRightIcon size={14} />
        </span>
      </a>

      <h1 className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl px-4 leading-[1.1]">
        Execute Flawless Events at{' '}
        <span className="relative inline-block">
          <span className="relative z-10 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
            Global Scale
          </span>
          <span className="absolute -bottom-2 left-0 w-full h-3 bg-indigo-100/50 -rotate-1 -z-0 rounded-full" />
        </span>
      </h1>

      <p className="text-lg md:text-xl text-slate-600 max-w-2xl mt-8 px-4 leading-relaxed">
        The all-in-one Event OS for modern organizers. Manage registrations,
        bulk QR ticketing, and real-time analytics with effortless precision.
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-4 mt-10 px-4">
        <button className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 px-10 py-4 rounded-xl text-white font-semibold flex items-center justify-center gap-2">
          <TicketIcon size={20} />
          <span>Create Your Event</span>
        </button>
        <button className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white/50 backdrop-blur-md border border-slate-200 px-8 py-4 rounded-xl text-slate-700 font-semibold hover:bg-white hover:border-indigo-300 transition-all duration-300 group">
          <SparklesIcon
            size={18}
            className="text-amber-500 group-hover:scale-110 transition-transform"
          />
          <span>See AI Analytics</span>
        </button>
      </div>

      {/* Dashboard Mockup Placeholder (CSS-based) */}
      <div className="relative mt-20 w-full max-w-6xl px-4 group">
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent z-10 h-40 bottom-0" />
        <div className="relative rounded-2xl border border-slate-200 bg-white/50 backdrop-blur-sm p-4 shadow-2xl overflow-hidden group-hover:border-indigo-200 transition-colors">
          <div className="flex items-center gap-2 mb-4 px-2">
            <div className="w-3 h-3 rounded-full bg-slate-200" />
            <div className="w-3 h-3 rounded-full bg-slate-200" />
            <div className="w-3 h-3 rounded-full bg-slate-200" />
          </div>
          <div className="aspect-[16/9] w-full rounded-lg bg-slate-50 overflow-hidden relative border border-slate-100">
            {/* Mock Dashboard Content */}
            <div className="absolute inset-0 p-8 grid grid-cols-3 gap-6">
              <div className="col-span-2 space-y-6">
                <div className="h-12 w-1/3 bg-white rounded-lg border border-slate-100 shadow-sm animate-pulse" />
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-24 bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2">
                    <div className="h-2 w-1/2 bg-slate-100 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  </div>
                  <div className="h-24 bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2">
                    <div className="h-2 w-1/2 bg-slate-100 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  </div>
                  <div className="h-24 bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2">
                    <div className="h-2 w-1/2 bg-slate-100 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  </div>
                </div>
                <div className="h-64 bg-white rounded-2xl border border-slate-100 shadow-sm p-8 flex flex-col justify-end">
                  <div className="flex items-end gap-2 h-full">
                    {[40, 70, 45, 90, 65, 80, 50, 95, 75, 60].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-indigo-100 rounded-t-lg group-hover:bg-indigo-500 transition-colors duration-500"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <div className="h-full bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
                  <div className="h-4 w-1/2 bg-slate-200 rounded" />
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-50" />
                        <div className="flex-1 space-y-2">
                          <div className="h-2 w-full bg-slate-100 rounded" />
                          <div className="h-2 w-2/3 bg-slate-50 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
