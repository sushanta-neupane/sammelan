"use client";

import { DownloadIcon, FileSpreadsheetIcon, FileTextIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { EventReportData } from "@/lib/reports/event-report";
import type {
  AttendeeType,
  EventPaymentType,
  SubEventType,
} from "@/lib/types/event.types";

type EventReportExporterProps = {
  report: EventReportData;
  attendees: AttendeeType[];
  payments: EventPaymentType[];
  subEvents: SubEventType[];
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const formatCurrency = (value: number) => `Rs ${value.toFixed(2)}`;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const escapeCsv = (value: string | number | null | undefined) => {
  const normalized = value == null ? "" : String(value);
  const escaped = normalized.replace(/"/g, '""');
  return `"${escaped}"`;
};

const downloadBlob = (filename: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const buildCsv = ({
  report,
  attendees,
  payments,
  subEvents,
}: EventReportExporterProps) => {
  const sections: string[] = [];

  const pushRows = (rows: Array<Array<string | number | null | undefined>>) => {
    rows.forEach((row) => {
      sections.push(row.map((cell) => escapeCsv(cell)).join(","));
    });
    sections.push("");
  };

  pushRows([
    ["Event report", report.event.title],
    ["Generated at", formatDateTime(report.generatedAt)],
    ["Event status", report.event.status],
    ["Event type", report.event.eventType],
  ]);

  pushRows([
    ["Overview metric", "Value"],
    ["Total attendees", report.overview.totalAttendees],
    ["Confirmed attendees", report.overview.confirmedAttendees],
    ["Pending attendees", report.overview.pendingAttendees],
    ["Cancelled attendees", report.overview.cancelledAttendees],
    ["Checked in attendees", report.overview.checkedInAttendees],
    ["Revenue collected", report.overview.totalRevenueCollected],
    ["Outstanding revenue", report.overview.outstandingRevenue],
    ["Check-in rate %", report.overview.checkInRate],
  ]);

  pushRows([
    ["Registration status", "Count"],
    ...report.registrationStatusBreakdown.map((item) => [
      item.label,
      item.count,
    ]),
  ]);

  pushRows([
    ["Payment status", "Count", "Amount"],
    ...report.paymentStatusBreakdown.map((item) => [
      item.label,
      item.count,
      item.amount,
    ]),
  ]);

  pushRows([
    [
      "Attendee",
      "Email",
      "Registration status",
      "Check-in status",
      "Checked in at",
      "Sub-event count",
    ],
    ...attendees.map((attendee) => [
      attendee.userName,
      attendee.userEmail,
      attendee.status,
      attendee.ticket?.checkInStatus ?? "not_checked_in",
      attendee.ticket?.checkedInAt ?? "",
      attendee.subEventCount,
    ]),
  ]);

  pushRows([
    [
      "Payment attendee",
      "Email",
      "Method",
      "Status",
      "Amount",
      "Created at",
      "Paid at",
    ],
    ...payments.map((payment) => [
      payment.userName ?? "Attendee",
      payment.userEmail ?? "",
      payment.method,
      payment.status,
      payment.amount,
      payment.createdAt,
      payment.paidAt ?? "",
    ]),
  ]);

  pushRows([
    [
      "Sub-event",
      "Type",
      "Assigned count",
      "Capacity",
      "Remaining capacity",
      "Price",
      "Active",
    ],
    ...subEvents.map((subEvent) => [
      subEvent.title,
      subEvent.type,
      subEvent.assignedCount ?? 0,
      subEvent.capacity ?? "",
      typeof subEvent.capacity === "number"
        ? Math.max(subEvent.capacity - (subEvent.assignedCount ?? 0), 0)
        : "",
      subEvent.price,
      subEvent.isActive ? "Yes" : "No",
    ]),
  ]);

  return sections.join("\n");
};

export default function EventReportExporter(props: EventReportExporterProps) {
  const { report } = props;
  const [isPdfPending, startPdfTransition] = useTransition();
  const [isCsvPending, setIsCsvPending] = useState(false);

  const fileBaseName = `${slugify(report.event.title || "event")}-overall-report`;

  const handleCsvDownload = () => {
    setIsCsvPending(true);

    try {
      const csv = buildCsv(props);
      downloadBlob(
        `${fileBaseName}.csv`,
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      );
    } finally {
      setIsCsvPending(false);
    }
  };

  const handlePdfDownload = () => {
    startPdfTransition(async () => {
      const [{ jsPDF }, autoTableModule] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      const autoTable = autoTableModule.default;
      const doc = new jsPDF();
      const getLastAutoTableY = () => {
        const pdf = doc as typeof doc & {
          lastAutoTable?: { finalY: number };
        };

        return (pdf.lastAutoTable?.finalY ?? 42) + 10;
      };

      doc.setFontSize(18);
      doc.text(report.event.title, 14, 20);
      doc.setFontSize(11);
      doc.text("Overall event activity report", 14, 28);
      doc.text(`Generated: ${formatDateTime(report.generatedAt)}`, 14, 34);

      autoTable(doc, {
        startY: 42,
        head: [["Overview metric", "Value"]],
        body: [
          ["Status", report.event.status],
          ["Event type", report.event.eventType],
          ["Total attendees", String(report.overview.totalAttendees)],
          ["Confirmed attendees", String(report.overview.confirmedAttendees)],
          ["Checked in attendees", String(report.overview.checkedInAttendees)],
          [
            "Revenue collected",
            formatCurrency(report.overview.totalRevenueCollected),
          ],
          [
            "Outstanding revenue",
            formatCurrency(report.overview.outstandingRevenue),
          ],
          ["Check-in rate", `${report.overview.checkInRate}%`],
        ],
        styles: { fontSize: 10 },
      });

      autoTable(doc, {
        head: [["Registration status", "Count"]],
        body: report.registrationStatusBreakdown.map((item) => [
          item.label,
          String(item.count),
        ]),
        startY: getLastAutoTableY(),
        styles: { fontSize: 10 },
      });

      autoTable(doc, {
        head: [["Payment status", "Count", "Amount"]],
        body: report.paymentStatusBreakdown.map((item) => [
          item.label,
          String(item.count),
          formatCurrency(item.amount),
        ]),
        startY: getLastAutoTableY(),
        styles: { fontSize: 10 },
      });

      autoTable(doc, {
        head: [["Sub-event", "Assigned", "Capacity", "Price"]],
        body: report.subEventBreakdown.map((subEvent) => [
          subEvent.title,
          String(subEvent.assignedCount),
          subEvent.capacity == null ? "Unlimited" : String(subEvent.capacity),
          formatCurrency(subEvent.price),
        ]),
        startY: getLastAutoTableY(),
        styles: { fontSize: 10 },
      });

      doc.save(`${fileBaseName}.pdf`);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        variant="outline"
        onClick={handleCsvDownload}
        disabled={isCsvPending}
      >
        <FileSpreadsheetIcon className="mr-2 h-4 w-4" />
        {isCsvPending ? "Generating CSV..." : "Export CSV"}
      </Button>
      <Button type="button" onClick={handlePdfDownload} disabled={isPdfPending}>
        {isPdfPending ? (
          <DownloadIcon className="mr-2 h-4 w-4 animate-pulse" />
        ) : (
          <FileTextIcon className="mr-2 h-4 w-4" />
        )}
        {isPdfPending ? "Generating PDF..." : "Generate PDF report"}
      </Button>
    </div>
  );
}
