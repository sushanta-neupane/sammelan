import type { Metadata } from 'next';
import { Google_Sans, Google_Sans_Flex } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import PermissionsProvider from '@/lib/providers/PermissionsProvider';
import { cn } from '@/lib/utils';

const google_sans_flex = Google_Sans_Flex({
  variable: '--font-google_sans_flex',
  subsets: ['latin'],
  display: 'swap',
  weight: ['100', '300', '400', '700', '900'],
  fallback: ['sans-serif'],
});

const google_sans = Google_Sans({
  variable: '--font-google_sans',
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '700'],
  fallback: ['sans-serif'],
});

const description = 'Dress Nepal- Online Shopping in Nepal';

export const metadata: Metadata = {
  title: {
    default: 'Dress Nepal Vendor',
    template: `%s - DN Vendor`,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_URL as string),
  description,
  keywords: ['Dress Nepal', 'Online Shopping in Nepal'],
  authors: [
    {
      name: 'YHH IT SOLUTIONS',
      url: new URL('https://yhhits.com/'),
    },
  ],
  creator: 'YHH IT SOLUTIONS',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_URL as string,
    title: 'Dress Nepal Vendor',
    description,
    siteName: 'Dress Nepal Vendor',
    // TODO: Need to decide which image to set as open graph image
    // images: [
    //   {
    //     url: `${process.env.NEXT_PUBLIC_URL}/og.jpg`,
    //     width: 1200,
    //     height: 630,
    //     alt: "Dress Nepal",
    //   },
    // ],
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={cn(
          `${google_sans_flex.className} ${google_sans.variable}`,
          'antialiased  bg-lotion',
        )}
      >
        <PermissionsProvider>
          {children}
          <Toaster expand={true} />
        </PermissionsProvider>
      </body>
    </html>
  );
}
