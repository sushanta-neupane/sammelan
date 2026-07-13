import { notFound } from "next/navigation";
import { getEventBadgeExport } from "@/action/event.action";
import type {
  BadgeExportAttendeeType,
  BadgeExportPassType,
  EventBadgeExportType,
} from "@/lib/types/event.types";
import { requireEventAccess } from "../../_lib/event-access";
import {
  BADGE_TEMPLATE_OPTIONS,
  type BadgeTemplateId,
  isBadgeTemplateId,
} from "../_components/badge-template-options";
import BadgePrintToolbar from "./_components/BadgePrintToolbar";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

const formatSubEventType = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const TemplateBadge = ({
  template,
  exportData,
  attendee,
}: {
  template: BadgeTemplateId;
  exportData: EventBadgeExportType;
  attendee: BadgeExportAttendeeType;
}) => {
  if (template === "lanyard") {
    return <LanyardBadge exportData={exportData} attendee={attendee} />;
  }

  if (template === "compact") {
    return <CompactBadge exportData={exportData} attendee={attendee} />;
  }

  return <ClassicBadge exportData={exportData} attendee={attendee} />;
};

const QrBlock = ({ svg, className }: { svg: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />
);

const SubEventPassGrid = ({
  passes,
  dense = false,
}: {
  passes: BadgeExportPassType[];
  dense?: boolean;
}) => {
  if (passes.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white/70 px-4 py-3 text-xs text-slate-500">
        No sub-event add-ons assigned.
      </div>
    );
  }

  return (
    <div className={dense ? "grid grid-cols-2 gap-2" : "grid gap-2"}>
      {passes.map((pass) => (
        <div
          key={pass.id}
          className="rounded-xl border border-slate-200 bg-white px-3 py-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {pass.title}
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">
                {formatSubEventType(pass.type)}
              </p>
            </div>
            <div className="h-16 w-16 shrink-0 rounded-xl bg-white p-1 shadow-sm">
              <QrBlock
                svg={pass.qrSvg}
                className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
              />
            </div>
          </div>
          <p className="mt-2 text-[11px] font-medium text-slate-500">
            {pass.code} •{" "}
            {pass.scanMode === "multi_use" ? "Multi entry" : "Single entry"}
          </p>
        </div>
      ))}
    </div>
  );
};

const ClassicBadge = ({
  exportData,
  attendee,
}: {
  exportData: EventBadgeExportType;
  attendee: BadgeExportAttendeeType;
}) => (
  <article className="print-card classic-badge overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.12)]">
    <div className="grid min-h-[11.5in] grid-cols-[1.1fr_0.9fr]">
      <section className="flex flex-col bg-[radial-gradient(circle_at_top_left,#fef3c7,transparent_32%),linear-gradient(135deg,#0f172a,#1e293b_55%,#334155)] p-7 text-white">
        <p className="text-xs uppercase tracking-[0.35em] text-amber-200">
          Event access pass
        </p>
        <h1 className="mt-3 text-3xl font-bold leading-tight">
          {exportData.event.title}
        </h1>
        <div className="mt-5 space-y-2 text-sm text-slate-200">
          <p>
            {formatDate(exportData.event.startAt)} •{" "}
            {formatTime(exportData.event.startAt)} to{" "}
            {formatTime(exportData.event.endAt)}
          </p>
          <p>
            {exportData.event.location || "Venue details shared by organizer"}
          </p>
        </div>

        <div className="mt-8 rounded-[1.75rem] border border-white/10 bg-white/10 p-5 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.32em] text-slate-300">
            Attendee
          </p>
          <p className="mt-3 text-3xl font-semibold">{attendee.attendeeName}</p>
          <p className="mt-2 text-sm text-slate-200">
            {attendee.attendeeEmail}
          </p>
          <div className="mt-4 inline-flex rounded-full bg-white/12 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white">
            {attendee.ticket.ticketCode}
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-3 text-xs uppercase tracking-[0.32em] text-slate-300">
            Included access
          </p>
          <SubEventPassGrid passes={attendee.subEventPasses} />
        </div>
      </section>

      <section className="flex flex-col justify-between bg-white p-7">
        <div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.32em] text-slate-500">
                  Main entry QR
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">
                  Scan at the gate
                </p>
              </div>
              <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
                {attendee.ticket.ticketType}
              </span>
            </div>
            <div className="mt-5 rounded-[1.75rem] bg-white p-5 shadow-sm">
              <QrBlock
                svg={attendee.ticket.qrSvg}
                className="mx-auto aspect-square w-full max-w-[16rem] [&>svg]:h-full [&>svg]:w-full"
              />
            </div>
          </div>

          <div className="mt-5 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-semibold text-slate-900">Entry notes</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>Use the large QR for main-event entry.</li>
              <li>
                Use the smaller QRs for assigned sub-events at their
                checkpoints.
              </li>
              <li>Keep this card visible at the venue for faster support.</li>
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 px-4 py-3 text-xs uppercase tracking-[0.24em] text-slate-500">
          Registration {attendee.registrationId.slice(0, 8)} • Status{" "}
          {attendee.registrationStatus}
        </div>
      </section>
    </div>
  </article>
);

const LanyardBadge = ({
  exportData,
  attendee,
}: {
  exportData: EventBadgeExportType;
  attendee: BadgeExportAttendeeType;
}) => (
  <article className="print-card mx-auto w-full max-w-[4.1in] overflow-hidden rounded-[2.1rem] border border-slate-200 bg-[linear-gradient(180deg,#eff6ff,#ffffff_40%,#fff7ed)] p-4 shadow-[0_24px_60px_rgba(15,23,42,0.12)]">
    <div className="mx-auto mb-4 h-2.5 w-20 rounded-full bg-slate-400/40" />
    <div className="rounded-[1.8rem] bg-white p-5 shadow-sm">
      <p className="text-xs uppercase tracking-[0.3em] text-sky-600">
        Gate badge
      </p>
      <h1 className="mt-3 text-2xl font-bold leading-tight text-slate-900">
        {exportData.event.title}
      </h1>
      <div className="mt-3 space-y-1 text-sm text-slate-500">
        <p>{formatDate(exportData.event.startAt)}</p>
        <p>
          {exportData.event.location || "Venue details shared by organizer"}
        </p>
      </div>

      <div className="mt-6 rounded-[1.6rem] bg-slate-950 p-4 text-white">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-300">
          Attendee
        </p>
        <p className="mt-3 text-2xl font-semibold leading-tight">
          {attendee.attendeeName}
        </p>
        <p className="mt-2 text-sm text-slate-300">{attendee.attendeeEmail}</p>
      </div>

      <div className="mt-5 rounded-[1.6rem] border border-slate-200 p-4">
        <div className="rounded-[1.4rem] bg-white p-3">
          <QrBlock
            svg={attendee.ticket.qrSvg}
            className="mx-auto aspect-square w-full max-w-[11rem] [&>svg]:h-full [&>svg]:w-full"
          />
        </div>
        <p className="mt-3 text-center text-sm font-semibold text-slate-900">
          {attendee.ticket.ticketCode}
        </p>
        <p className="mt-1 text-center text-xs uppercase tracking-[0.24em] text-slate-500">
          Main event entry
        </p>
      </div>

      <div className="mt-5">
        <p className="mb-3 text-xs uppercase tracking-[0.24em] text-slate-500">
          Sub-event access
        </p>
        <SubEventPassGrid passes={attendee.subEventPasses} dense />
      </div>
    </div>
  </article>
);

const CompactBadge = ({
  exportData,
  attendee,
}: {
  exportData: EventBadgeExportType;
  attendee: BadgeExportAttendeeType;
}) => (
  <article className="print-card overflow-hidden rounded-[1.75rem] border border-amber-200 bg-[linear-gradient(135deg,#fffbeb,#ffffff_45%,#eff6ff)] p-5 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-amber-700">
          Bulk access card
        </p>
        <h1 className="mt-2 text-xl font-bold text-slate-900">
          {exportData.event.title}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {formatDate(exportData.event.startAt)} •{" "}
          {exportData.event.location || "Venue details shared by organizer"}
        </p>
      </div>
      <div className="rounded-[1.25rem] bg-white p-3 shadow-sm">
        <QrBlock
          svg={attendee.ticket.qrSvg}
          className="aspect-square w-28 [&>svg]:h-full [&>svg]:w-full"
        />
      </div>
    </div>

    <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]">
      <div className="rounded-[1.5rem] bg-slate-950 p-4 text-white">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-300">
          Attendee
        </p>
        <p className="mt-2 text-2xl font-semibold">{attendee.attendeeName}</p>
        <p className="mt-2 text-sm text-slate-300">{attendee.attendeeEmail}</p>
        <p className="mt-4 text-xs uppercase tracking-[0.24em] text-amber-200">
          {attendee.ticket.ticketCode} • {attendee.ticket.ticketType}
        </p>
      </div>
      <div className="rounded-[1.5rem] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Quick notes</p>
        <p className="mt-2">Large QR: gate entry</p>
        <p className="mt-1">Small QRs: assigned sub-events</p>
      </div>
    </div>

    <div className="mt-4">
      <SubEventPassGrid passes={attendee.subEventPasses} dense />
    </div>
  </article>
);

export default async function BadgeExportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { id } = await params;
  const { template } = await searchParams;

  await requireEventAccess(id, { requiredPermission: "canViewRegistrations" });

  const selectedTemplate =
    template && isBadgeTemplateId(template) ? template : "classic";
  const exportResponse = await getEventBadgeExport(id);

  if (!exportResponse.success || !exportResponse.data) {
    notFound();
  }

  const exportData = exportResponse.data;
  const templateMeta =
    BADGE_TEMPLATE_OPTIONS.find((item) => item.id === selectedTemplate) ??
    BADGE_TEMPLATE_OPTIONS[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <style>{`
        @page {
          size: auto;
          margin: 12mm;
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: white !important;
          }
          .print-card {
            break-inside: avoid;
            page-break-inside: avoid;
            box-shadow: none !important;
          }
        }
      `}</style>

      <BadgePrintToolbar />

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Info card */}
        <div className="no-print mb-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Template selected
              </p>
              <h1 className="mt-1 text-2xl font-bold text-foreground">
                {templateMeta.name}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {exportData.attendees.length === 0
                  ? "No attendees to print yet."
                  : `${exportData.attendees.length} badge${exportData.attendees.length === 1 ? "" : "s"} ready — each card includes the main event QR and any assigned sub-event passes.`}
              </p>
            </div>
            <div className="shrink-0">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                {exportData.attendees.length} attendee
                {exportData.attendees.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>

        {/* Badge grid */}
        {exportData.attendees.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white py-16 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              No attendees registered yet.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Badges will appear here once attendees register.
            </p>
          </div>
        ) : (
          <div
            className={
              selectedTemplate === "lanyard"
                ? "grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
                : selectedTemplate === "compact"
                  ? "grid gap-6 xl:grid-cols-2"
                  : "grid gap-8"
            }
          >
            {exportData.attendees.map((attendee) => (
              <TemplateBadge
                key={attendee.registrationId}
                template={selectedTemplate}
                exportData={exportData}
                attendee={attendee}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
