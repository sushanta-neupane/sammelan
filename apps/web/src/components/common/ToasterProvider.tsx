"use client";

import { Toaster } from "sonner";

export default function ToasterProvider() {
  return (
    <Toaster
      richColors
      closeButton
      position="top-right"
      toastOptions={{
        classNames: {
          toast: "rounded-2xl",
          title: "font-semibold",
          description: "text-slate-600",
        },
      }}
    />
  );
}
