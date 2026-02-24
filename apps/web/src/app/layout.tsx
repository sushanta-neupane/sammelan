import './globals.css';

import { Plus_Jakarta_Sans } from 'next/font/google';
import Footer from '@/components/common/Footer';
import { cn } from '@/lib/utils';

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
        {children}
        <Footer />
      </body>
    </html>
  );
}
