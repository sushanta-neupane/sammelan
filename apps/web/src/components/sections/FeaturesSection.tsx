import SectionTitle from '@/components/common/SectionTitle';
import Image from 'next/image';
import { BarChart3Icon, QrCodeIcon, Users2Icon } from 'lucide-react';

const features = [
  {
    title: 'Insightful Dashboards',
    description:
      'Real-time analytics for ticket sales, attendee demographics, and entry stats to optimize your event performance.',
    image:
      'https://images.unsplash.com/photo-1551288049-bbbda5366a71?q=80&w=2070&auto=format&fit=crop',
    icon: BarChart3Icon,
  },
  {
    title: 'Bulk QR Ticketing',
    description:
      'Generate and distribute thousands of unique QR codes instantly. Integrated scanning for seamless entry management.',
    image:
      'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?q=80&w=2070&auto=format&fit=crop',
    icon: QrCodeIcon,
  },
  {
    title: 'Seamless Collaboration',
    description:
      'Organize as a team with dedicated roles for creators, hosts, and volunteers. Real-time coordination in one workspace.',
    image:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop',
    icon: Users2Icon,
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-slate-50/50">
      <SectionTitle
        text1="Capabilities"
        text2="The OS for Modern Events"
        text3="Everything you need to plan, market, and execute high-impact events of any scale."
      />

      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-20">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500"
            >
              <div className="relative h-56 overflow-hidden">
                <Image
                  className="object-cover group-hover:scale-110 transition-transform duration-700"
                  src={feature.image}
                  alt={feature.title}
                  fill
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md p-2 rounded-xl border border-white/50 shadow-sm">
                  <feature.icon size={20} className="text-indigo-600" />
                </div>
              </div>

              <div className="p-8">
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-slate-600 mt-3 leading-relaxed">
                  {feature.description}
                </p>
                <button className="mt-6 flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
                  Learn more
                  <span className="block w-4 h-[1px] bg-indigo-600 group-hover:w-8 transition-all duration-300" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
