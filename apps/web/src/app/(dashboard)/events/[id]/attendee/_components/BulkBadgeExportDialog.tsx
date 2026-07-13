"use client";

import { ExternalLinkIcon, IdCardIcon, PrinterIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  BADGE_TEMPLATE_OPTIONS,
  type BadgeTemplateId,
} from "./badge-template-options";

type BulkBadgeExportDialogProps = {
  eventId: string;
  attendeeCount: number;
};

export default function BulkBadgeExportDialog({
  eventId,
  attendeeCount,
}: BulkBadgeExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<BadgeTemplateId>("classic");

  const selectedTemplateMeta = useMemo(
    () =>
      BADGE_TEMPLATE_OPTIONS.find(
        (template) => template.id === selectedTemplate,
      ) ?? BADGE_TEMPLATE_OPTIONS[0],
    [selectedTemplate],
  );

  const openPrintView = () => {
    const url = `/events/${eventId}/attendee/badges?template=${selectedTemplate}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <IdCardIcon className="mr-2 h-4 w-4" />
        Bulk QR badges
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl overflow-hidden p-0">
          <DialogHeader className="border-b border-slate-200">
            <DialogTitle>Bulk badge export</DialogTitle>
            <DialogDescription>
              Choose a badge template for {attendeeCount} attendees. The print
              view includes the attendee name, event name, main entry QR, and
              mini sub-event access QRs where available.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 px-6 py-5 md:grid-cols-3">
            {BADGE_TEMPLATE_OPTIONS.map((template) => {
              const isSelected = template.id === selectedTemplate;

              return (
                <button
                  type="button"
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={cn(
                    "rounded-3xl border p-4 text-left transition",
                    isSelected
                      ? "border-slate-900 bg-slate-950 text-white shadow-xl"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                  )}
                >
                  <div
                    className={cn(
                      "mb-4 overflow-hidden rounded-2xl border",
                      isSelected
                        ? "border-white/20 bg-white/10"
                        : "border-slate-200 bg-slate-100",
                    )}
                  >
                    {template.id === "classic" ? (
                      <div className="flex aspect-[1.55/1]">
                        <div className="flex-1 bg-[linear-gradient(135deg,#0f172a,#334155)] p-4">
                          <div className="h-2 w-20 rounded-full bg-white/80" />
                          <div className="mt-3 h-2 w-28 rounded-full bg-white/50" />
                          <div className="mt-10 grid grid-cols-3 gap-2">
                            <div className="col-span-2 h-16 rounded-2xl bg-white/10" />
                            <div className="h-16 rounded-2xl bg-white" />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {template.id === "lanyard" ? (
                      <div className="mx-auto aspect-[0.72/1] w-[60%] rounded-[1.75rem] bg-[linear-gradient(180deg,#f8fafc,#dbeafe)] p-3">
                        <div className="mx-auto mb-3 h-2 w-14 rounded-full bg-slate-500/60" />
                        <div className="rounded-[1.25rem] bg-white p-3 shadow-sm">
                          <div className="h-2 w-16 rounded-full bg-slate-800" />
                          <div className="mt-2 h-2 w-12 rounded-full bg-slate-300" />
                          <div className="mt-4 h-24 rounded-2xl bg-slate-900" />
                        </div>
                      </div>
                    ) : null}

                    {template.id === "compact" ? (
                      <div className="aspect-[1.6/1] bg-[linear-gradient(135deg,#f8fafc,#fef3c7)] p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="h-2 w-20 rounded-full bg-slate-900" />
                            <div className="mt-2 h-2 w-24 rounded-full bg-slate-300" />
                          </div>
                          <div className="h-14 w-14 rounded-2xl bg-white shadow-sm" />
                        </div>
                        <div className="mt-4 grid grid-cols-4 gap-2">
                          <div className="h-10 rounded-xl bg-white/80" />
                          <div className="h-10 rounded-xl bg-white/80" />
                          <div className="h-10 rounded-xl bg-white/80" />
                          <div className="h-10 rounded-xl bg-white/80" />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <p className="text-base font-semibold">{template.name}</p>
                  <p
                    className={cn(
                      "mt-2 text-sm leading-6",
                      isSelected ? "text-white/75" : "text-slate-500",
                    )}
                  >
                    {template.description}
                  </p>
                </button>
              );
            })}
          </div>

          <DialogFooter>
            <div className="mr-auto hidden items-center gap-2 text-sm text-slate-500 md:flex">
              <PrinterIcon className="h-4 w-4" />
              Best flow: open preview, then print or save as PDF from the
              browser.
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={openPrintView}>
              <ExternalLinkIcon className="mr-2 h-4 w-4" />
              Open {selectedTemplateMeta.name}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
