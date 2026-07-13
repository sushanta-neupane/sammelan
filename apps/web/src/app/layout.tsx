import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import ToasterProvider from "@/components/common/ToasterProvider";
import { env } from "@/env";
import { cn } from "@/lib/utils";
import { PwaRegister } from "./pwa-register";

const appUrl = env.NEXT_PUBLIC_URL;

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
  weight: ["200", "300", "400", "500", "600", "700"],
  fallback: ["sans-serif"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Sammelan",
    template: "%s | Sammelan",
  },
  description:
    "Discover, manage, and attend events with an installable progressive web app experience.",
  keywords:
    "event management, event discovery, nepal events, sammelan, ticketing, event platform",
  applicationName: "Sammelan",
  authors: [
    {
      name: "Sushanta Neupane",
      url: new URL("https://github.com/sushanta-neupane"),
    },
  ],
  creator: "Sushanta Neupane",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/assets/web-app-manifest-192x192.png", sizes: "192x192" },
      { url: "/assets/web-app-manifest-512x512.png", sizes: "512x512" },
    ],
    apple: [{ url: "/assets/web-app-manifest-192x192.png", sizes: "192x192" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sammelan",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Sammelan",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@sushantanp",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8fafc",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={cn("antialiased", bricolage.variable, inter.className)}>
        <PwaRegister />
        {children}
        <ToasterProvider />
      </body>
    </html>
  );
}
