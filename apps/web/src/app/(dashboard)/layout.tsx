import { redirect } from "next/navigation";
import type React from "react";
import { getCookiesUser } from "@/action/auth.action";
import MarketingNavbar from "@/components/common/MarketingNavbar";
import Sidebar from "@/components/dashboard/Sidebar";
import SidebarMobile from "@/components/dashboard/SidebarMobile";
import { getCookies } from "@/lib/api";

const DashboardLayout = async ({ children }: { children: React.ReactNode }) => {
  const token = await getCookies();
  const isAuthenticated = !!token;
  if (!isAuthenticated) {
    redirect("/login");
  }

  const user = isAuthenticated ? await getCookiesUser() : null;
  const role = user?.role;

  return (
    <div className="min-h-screen bg-slate-50">
      <MarketingNavbar
        isAuthenticated={isAuthenticated}
        user={user ?? undefined}
      />
      <div className="flex pt-[72px]">
        <Sidebar role={role} />
        <main className="min-w-0 flex-1 lg:pl-[88px]">
          <div className="sticky top-[72px] z-30 border-b border-slate-200/70 bg-slate-50/80 px-4 py-3 backdrop-blur lg:hidden">
            <SidebarMobile role={role} />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
