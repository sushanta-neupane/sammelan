import { companiesLogo } from '@/lib/data/companiesLogo';
import React from 'react';
import Marquee from 'react-fast-marquee';

export default function TrustedCompanies() {
  return (
    <div className="w-full py-16">
      <h3 className="text-sm text-center text-slate-400 mb-10 font-semibold uppercase tracking-widest">
        Trusted by industry leaders worldwide
      </h3>
      <Marquee
        className="max-w-5xl mx-auto"
        gradient={true}
        gradientColor="white"
        speed={30}
      >
        <div className="flex items-center justify-center gap-12">
          {[...companiesLogo, ...companiesLogo].map((company, index) => (
            <div
              key={index}
              className="opacity-70 hover:opacity-100 transition-opacity duration-300 transform scale-90 md:scale-100"
            >
              {company.logo}
            </div>
          ))}
        </div>
      </Marquee>
    </div>
  );
}
