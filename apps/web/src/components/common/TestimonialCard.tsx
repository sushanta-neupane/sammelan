import Image from "next/image";

interface Testimonial {
  image: string;
  name: string;
  handle: string;
  content: string;
}

export default function TestimonialCard({
  testimonial,
}: {
  testimonial: Testimonial;
}) {
  return (
    <div className="p-6 rounded-2xl mx-4 bg-slate-50 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 w-80 shrink-0">
      <div className="flex gap-3">
        <Image
          className="size-12 rounded-full ring-2 ring-[#14B8A6]/15"
          src={testimonial.image}
          alt={testimonial.name}
          height={48}
          width={48}
        />
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1">
            <p className="font-semibold text-slate-900">{testimonial.name}</p>
          </div>
          <span className="text-xs text-slate-500">{testimonial.handle}</span>
        </div>
      </div>
      <p className="text-[15px] pt-4 text-slate-600 leading-relaxed italic">
        "{testimonial.content}"
      </p>
    </div>
  );
}
