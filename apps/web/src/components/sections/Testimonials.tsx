import Marquee from "react-fast-marquee";
import SectionTitle from "@/components/common/SectionTitle";
import TestimonialCard from "@/components/common/TestimonialCard";
import { testimonialsData } from "@/lib/data/testimonialsData";

export default function Testimonials() {
  return (
    <>
      <SectionTitle
        text2="Our Social Proof"
        text3="A visual collection of our most recent works - each piece crafted with intention, emotion and style."
      />

      <Marquee className="mt-11" gradient={false} speed={25}>
        <div className="flex items-center justify-center py-5">
          {[...testimonialsData, ...testimonialsData].map(
            (testimonial, index) => (
              <TestimonialCard key={index} testimonial={testimonial} />
            ),
          )}
        </div>
      </Marquee>
      <Marquee gradient={false} speed={25} direction="right">
        <div className="flex items-center justify-center py-5">
          {[...testimonialsData, ...testimonialsData].map(
            (testimonial, index) => (
              <TestimonialCard key={index} testimonial={testimonial} />
            ),
          )}
        </div>
      </Marquee>
    </>
  );
}
