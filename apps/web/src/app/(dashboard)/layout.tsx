import type React from 'react';
import DashboardNavbar from '@/components/dashboard/DashboardNavbar';

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-white">
      <DashboardNavbar />
      <main className="w-full">{children}</main>
    </div>
  );
};

export default DashboardLayout;
