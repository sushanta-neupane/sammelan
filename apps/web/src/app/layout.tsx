import Navbar from '@/components/common/Navbar';
import './globals.css';

import { cn } from '@/lib/utils';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Footer from '@/components/common/Footer';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={cn('antialiased', plusJakartaSans.className)}>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
