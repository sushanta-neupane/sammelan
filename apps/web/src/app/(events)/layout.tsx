import type React from "react";
import { getCookiesUser } from "@/action/auth.action";
import Footer from "@/components/common/Footer";
import MarketingNavbar from "@/components/common/MarketingNavbar";
import { getCookies } from "@/lib/api";

const EventsLayout = async ({ children }: { children: React.ReactNode }) => {
  const token = await getCookies();
  const isAuthenticated = !!token;
  const user = isAuthenticated ? await getCookiesUser() : null;

  return (
    <main>
      <MarketingNavbar
        isAuthenticated={isAuthenticated}
        user={user ?? undefined}
      />
      {children}
      <Footer />
    </main>
  );
};

export default EventsLayout;
