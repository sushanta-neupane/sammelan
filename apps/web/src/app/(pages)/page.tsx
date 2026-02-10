import HeroSection from '@/components/sections/HeroSection';
import TrustedCompanies from '@/components/sections/TrustedCompanies';
import FeaturesSection from '@/components/sections/FeaturesSection';
import Testimonials from '@/components/sections/Testimonials';
import Pricing from '@/components/sections/Pricing';
import { FaqSection } from '@/components/sections/FaqSection';
import BottomBanner from '@/components/sections/BottomBanner';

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
