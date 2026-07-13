import Link from "next/link";

export default function BottomBanner() {
  return (
    <section className="px-4 mt-32 mb-20">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-slate-800 p-12 md:p-20 text-center shadow-2xl shadow-black/20">
        <div className="relative z-10 flex flex-col items-center gap-8">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 text-slate-50 text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-[#14B8A6]" />
            <span>Trusted by 10,000+ Event Organizers</span>
          </div>

          <h2 className="text-4xl md:text-6xl font-bold text-slate-100 max-w-3xl leading-[1.1]">
            Ready to host your next <br className="hidden md:block" />
            unforgettable event?
          </h2>

          <p className="text-slate-200 text-lg md:text-xl max-w-2xl leading-relaxed">
            Join the future of event management. Start for free today and scale
            as your community grows.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto">
            <Link href={"/dashboard/create"}>
              <button
                type="button"
                className="bg-slate-50 hover:bg-white text-slate-900 px-10 py-4 rounded-full font-bold flex items-center justify-center gap-2 transition-all duration-300 border border-slate-200 shadow-sm shadow-black/10 hover:shadow-black/15 hover:-translate-y-0.5"
              >
                Get Started Now
              </button>
            </Link>
            <button
              type="button"
              className="bg-transparent backdrop-blur-md text-slate-100 border border-white/20 px-10 py-4 rounded-full font-bold hover:bg-white/10 transition-all"
            >
              Talk to an Expert
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
