"use client";

import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BadgePrintToolbar() {
  return (
    <div className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3.5">
        <div>
          <p className="text-sm font-semibold text-foreground">
            Bulk badge export
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Use the browser print dialog to print or save as PDF.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-4 w-4" />
            Close
          </Button>
          <Button type="button" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print badges
          </Button>
        </div>
      </div>
    </div>
  );
}
