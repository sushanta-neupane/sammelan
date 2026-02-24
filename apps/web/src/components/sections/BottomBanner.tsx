import { ArrowRightIcon, SparklesIcon } from 'lucide-react';

export default function BottomBanner() {
  return (
    <section className="container mx-auto px-4 mt-32 mb-20 max-w-7xl">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-indigo-600 p-12 md:p-20 text-center shadow-2xl shadow-indigo-200">
        {/* Background decorative blobs */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500 rounded-full blur-3xl opacity-50" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-violet-500 rounded-full blur-3xl opacity-50" />

        <div className="relative z-10 flex flex-col items-center gap-8">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 text-white text-sm font-medium">
            <SparklesIcon size={16} className="text-amber-300" />
            <span>Trusted by 10,000+ Event Organizers</span>
          </div>

          <h2 className="text-4xl md:text-6xl font-bold text-white max-w-3xl leading-[1.1]">
            Ready to host your next <br className="hidden md:block" />
            unforgettable event?
          </h2>

          <p className="text-indigo-100 text-lg md:text-xl max-w-2xl leading-relaxed">
            Join the future of event management. Start for free today and scale
            as your community grows.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto">
            <button className="bg-white text-indigo-700 hover:bg-slate-50 px-10 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
              Get Started Now
              <ArrowRightIcon size={18} />
            </button>
            <button className="bg-indigo-500/30 backdrop-blur-md text-white border border-indigo-200/20 px-10 py-4 rounded-2xl font-bold hover:bg-indigo-500/40 transition-all">
              Talk to an Expert
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
