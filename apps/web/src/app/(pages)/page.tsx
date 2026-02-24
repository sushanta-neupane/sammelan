import BottomBanner from '@/components/sections/BottomBanner';
import { FaqSection } from '@/components/sections/FaqSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import HeroSection from '@/components/sections/HeroSection';
import Pricing from '@/components/sections/Pricing';
import Testimonials from '@/components/sections/Testimonials';
import TrustedCompanies from '@/components/sections/TrustedCompanies';

const Page = () => {
  return (
    <>
      <HeroSection />
      <TrustedCompanies />
      <FeaturesSection />
      <Testimonials />
      <Pricing />
      <FaqSection />
      <BottomBanner />
    </>
  );
};

export default Page;
