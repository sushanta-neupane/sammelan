import { redirect } from "next/navigation";
import type React from "react";
import { getCookiesUser } from "@/action/auth.action";
import MarketingNavbar from "@/components/common/MarketingNavbar";
import ProfileTabsNav from "@/components/dashboard/ProfileSidebar";
import ProfileSidebarNav from "@/components/dashboard/ProfileSidebarNav";
import { getCookies } from "@/lib/api";

const ProfileGroupLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const token = await getCookies();
  if (!token) {
    redirect("/login");
  }

  const user = await getCookiesUser();

  return (
    <div className="min-h-screen bg-slate-50">
      <MarketingNavbar isAuthenticated user={user ?? undefined} />

      <div className="flex min-h-[calc(100vh-72px)] pt-18">
        {/* Desktop vertical sidebar */}
        <aside className="hidden w-56 shrink-0 border-r border-slate-200/80 bg-white lg:block">
          <div className="sticky top-18 h-[calc(100vh-72px)] overflow-y-auto py-4">
            <ProfileSidebarNav />
          </div>
        </aside>

        {/* Content area */}
        <div className="min-w-0 flex-1 bg-slate-50">
          {/* Mobile horizontal tabs */}
          <div className="sticky top-18 z-20 border-b border-slate-200/70 bg-white/90 px-4 py-2 backdrop-blur lg:hidden">
            <ProfileTabsNav />
          </div>

          <div className="px-6 py-8">
            <div className="mx-auto w-full max-w-3xl">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileGroupLayout;
