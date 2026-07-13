import SectionTitle from "@/components/common/SectionTitle";
import { pricingData } from "@/lib/data/pricingData";

type PricingPlan = (typeof pricingData)[number];

export default function Pricing() {
  return (
    <>
      <SectionTitle
        text2="Our Pricing Plans"
        text3="Flexible pricing options designed to meet your needs — whether you're just getting started or scaling up."
      />

      <div className="flex flex-wrap items-center justify-center gap-6 mt-16">
        {pricingData.map((plan: PricingPlan, index: number) => (
          <div
            key={index}
            className={`p-6 rounded-2xl max-w-75 w-full shadow-[0px_4px_26px] shadow-black/6 bg-slate-50 ${
              plan.mostPopular
                ? "relative pt-12 border border-[#14B8A6]/35"
                : ""
            }`}
          >
            {plan.mostPopular && (
              <div className="flex items-center text-xs gap-2 py-1.5 px-3 bg-[#14B8A6] text-slate-50 absolute top-4 right-4 rounded-full font-medium">
                <span className="w-2 h-2 rounded-full bg-slate-50/90" />
                <p>Most Popular</p>
              </div>
            )}
            <p className="text-slate-900">{plan.title}</p>
            <h4 className="text-3xl font-semibold mt-1 text-slate-900">
              ${plan.price}
              <span className="font-normal text-sm text-slate-500">/mo</span>
            </h4>
            <hr className="border-slate-200 my-8" />
            <div className="space-y-2 text-slate-600">
              {plan.features.map((feature, index: number) => (
                <div key={index} className="flex items-center gap-1.5">
                  <feature.icon size={18} className="text-slate-900" />
                  <span>{feature.name}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className={`transition w-full py-3 rounded-full font-semibold mt-8 ${
                plan.mostPopular
                  ? "bg-slate-900 hover:bg-slate-800 text-slate-50 shadow-sm shadow-black/20"
                  : "bg-slate-50 border border-slate-200 text-slate-900 hover:bg-slate-100 hover:border-slate-300"
              }`}
            >
              <span>{plan.buttonText}</span>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
