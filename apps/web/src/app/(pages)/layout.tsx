import type React from 'react';
import Navbar from '@/components/common/Navbar';
import { getCookies } from '@/lib/api';

const PageLayout = ({ children }: { children: React.ReactNode }) => {
  const token = getCookies();
  const isAuthenticated = !!token;

  return (
    <main>
      <Navbar isAuthenticated={isAuthenticated} />
      {children}
    </main>
  );
};

export default PageLayout;
