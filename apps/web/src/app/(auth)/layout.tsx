import type React from "react";

import Footer from "@/components/common/Footer";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main>
      {children}
      <Footer />
    </main>
  );
}
