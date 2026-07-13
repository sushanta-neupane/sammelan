"use client";

import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Keyboard,
  Loader2,
  X,
} from "lucide-react";
import Script from "next/script";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkInTicket, scanSubEventPass } from "@/action/ticket.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SubEventType } from "@/lib/types/event.types";
import { cn } from "@/lib/utils";

declare function jsQR(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: { inversionAttempts: string },
): { data: string } | null;

type CheckInStatusDetails = {
  outcome?: "checked_in" | "payment_pending";
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  ticketType?: string | null;
  pass?: {
    code?: string | null;
  };
  subEvent?: {
    id?: string | null;
    title?: string | null;
  };
  registration?: {
    userName?: string | null;
    userEmail?: string | null;
  };
  payment?: {
    id?: string;
    method?: "esewa" | "pay_at_event";
    status?: "initiated" | "pending" | "completed" | "failed" | "cancelled";
    amount?: number;
  };
};

type ScopeValue = "main" | string;
type ScanMode = "camera" | "reader";

const parseQrTokenType = (token: string): "event_ticket" | "sub_event_pass" => {
  try {
    const [, payload] = token.split(".");
    if (!payload) return "event_ticket";
    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return decoded.type === "sub_event_pass"
      ? "sub_event_pass"
      : "event_ticket";
  } catch {
    return "event_ticket";
  }
};

export default function CheckInClient({
  eventId,
  eventTitle,
  subEvents,
}: {
  eventId: string;
  eventTitle: string;
  subEvents: SubEventType[];
}) {
  const [scope, setScope] = useState<ScopeValue>("main");
  const [mode, setMode] = useState<ScanMode>("camera");
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    type: "idle" | "success" | "error" | "pending";
    message?: string;
    details?: CheckInStatusDetails;
  }>({ type: "idle" });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{
    scope: ScopeValue;
    token: string;
    at: number;
  } | null>(null);
  const isValidatingRef = useRef(false);
  const scopeRef = useRef<ScopeValue>("main");
  const readerInputRef = useRef<HTMLInputElement>(null);
  const [readerValue, setReaderValue] = useState("");

  const activeSubEvents = useMemo(
    () => subEvents.filter((item) => item.isActive !== false),
    [subEvents],
  );
  const selectedSubEvent =
    scope === "main" ? null : activeSubEvents.find((item) => item.id === scope);

  useEffect(() => {
    scopeRef.current = scope;
  }, [scope]);

  const validateToken = useCallback(
    async (token: string, scanScope: ScopeValue = scopeRef.current) => {
      const trimmed = token.trim();
      if (!trimmed || isValidatingRef.current) return;

      const tokenType = parseQrTokenType(trimmed);
      const expectingSubEvent = scanScope !== "main";
      const targetSubEvent =
        scanScope === "main"
          ? null
          : activeSubEvents.find((item) => item.id === scanScope);

      // A sub-event pass QR cannot be used for main event check-in.
      if (!expectingSubEvent && tokenType !== "event_ticket") {
        setStatus({
          type: "error",
          message:
            "Scanned code is a sub-event pass. Switch the scope above to that sub-event.",
        });
        return;
      }

      isValidatingRef.current = true;
      setIsLoading(true);
      setStatus({ type: "idle" });

      try {
        // When scanning for a sub-event, always call scanSubEventPass regardless
        // of token type — the backend handles both sub_event_pass tokens and
        // main event ticket tokens (auto-assigning a pass on first scan).
        const response = expectingSubEvent
          ? await scanSubEventPass(trimmed, scanScope)
          : await checkInTicket(trimmed, eventId);

        const details = response.data as CheckInStatusDetails | undefined;

        // Blocked: registered but the pay-at-event payment is still owed.
        if (!response.success && details?.outcome === "payment_pending") {
          setPendingToken(trimmed);
          setStatus({
            type: "pending",
            message: response.message || "Registered — payment pending.",
            details,
          });
          return;
        }

        if (response.success) {
          if (
            expectingSubEvent &&
            details?.subEvent?.id &&
            details.subEvent.id !== scanScope
          ) {
            setStatus({
              type: "error",
              message: `This pass is for "${details.subEvent.title}", not "${targetSubEvent?.title}".`,
            });
            return;
          }

          setStatus({
            type: "success",
            message: response.message || "Checked in successfully.",
            details,
          });
        } else {
          setStatus({
            type: "error",
            message: response.message || "Validation failed.",
          });
        }
      } catch (error) {
        console.error(error);
        setStatus({
          type: "error",
          message: "An unexpected error occurred during validation.",
        });
      } finally {
        setIsLoading(false);
        isValidatingRef.current = false;
      }
    },
    [activeSubEvents, eventId],
  );

  const confirmPaymentAndCheckIn = useCallback(async () => {
    if (!pendingToken || isConfirmingPayment) return;

    setIsConfirmingPayment(true);
    isValidatingRef.current = true;
    try {
      const response = await checkInTicket(pendingToken, eventId, true);
      const details = response.data as CheckInStatusDetails | undefined;

      if (response.success) {
        setPendingToken(null);
        setStatus({
          type: "success",
          message: response.message || "Payment collected and checked in.",
          details,
        });
      } else {
        setStatus({
          type: "error",
          message: response.message || "Could not collect payment.",
        });
      }
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        message: "An unexpected error occurred while collecting payment.",
      });
    } finally {
      setIsConfirmingPayment(false);
      isValidatingRef.current = false;
    }
  }, [pendingToken, isConfirmingPayment, eventId]);

  const stopCamera = useCallback(() => {
    if (scanLoopRef.current !== null) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsCameraOpen(false);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: jsQR is loaded as a global from a CDN <Script>; it has no stable identity to depend on.
  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      scanLoopRef.current = requestAnimationFrame(tick);
      return;
    }

    if (typeof jsQR === "undefined") {
      scanLoopRef.current = requestAnimationFrame(tick);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      scanLoopRef.current = requestAnimationFrame(tick);
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert",
    });

    if (code?.data && !isValidatingRef.current) {
      const now = Date.now();
      const last = lastScannedRef.current;
      const currentScope = scopeRef.current;
      const isDuplicate =
        last &&
        last.scope === currentScope &&
        last.token === code.data &&
        now - last.at < 3000;

      if (!isDuplicate) {
        lastScannedRef.current = {
          scope: currentScope,
          token: code.data,
          at: now,
        };
        validateToken(code.data, currentScope);
      }
    }

    scanLoopRef.current = requestAnimationFrame(tick);
  }, [validateToken]);

  const startCamera = useCallback(async () => {
    if (isCameraOpen) return;
    try {
      setIsCameraStarting(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraOpen(true);
      lastScannedRef.current = null;
      scanLoopRef.current = requestAnimationFrame(tick);
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        message: "Unable to open camera. Check browser permissions.",
      });
    } finally {
      setIsCameraStarting(false);
    }
  }, [isCameraOpen, tick]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    if (mode === "camera") {
      readerInputRef.current?.blur();
    } else {
      stopCamera();
      setStatus({ type: "idle" });
      setTimeout(() => readerInputRef.current?.focus(), 50);
    }
  }, [mode, stopCamera]);

  useEffect(() => {
    setStatus({ type: "idle" });
    lastScannedRef.current = null;
  }, []);

  const handleReaderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!readerValue.trim()) return;
    const token = readerValue;
    setReaderValue("");
    validateToken(token);
    setTimeout(() => readerInputRef.current?.focus(), 50);
  };

  const dismissResult = () => {
    setStatus({ type: "idle" });
    setPendingToken(null);
    lastScannedRef.current = null;
    if (mode === "reader") {
      setTimeout(() => readerInputRef.current?.focus(), 50);
    }
  };

  const isPending = status.type === "pending";
  const pendingAmount = status.details?.payment?.amount;

  const scopeLabel =
    scope === "main"
      ? `${eventTitle} (main event)`
      : (selectedSubEvent?.title ?? "Sub-event");

  const resultLabel =
    status.details?.subEvent?.title ||
    status.details?.ticketType ||
    status.details?.pass?.code ||
    null;

  const attendeeName =
    status.details?.attendeeName ||
    status.details?.registration?.userName ||
    null;

  const attendeeEmail =
    status.details?.attendeeEmail ||
    status.details?.registration?.userEmail ||
    null;

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js"
        strategy="afterInteractive"
      />

      <div className="space-y-4">
        {/* Scope selector */}
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-foreground">Scanning for</p>
          <Select
            value={scope}
            onValueChange={(val) => {
              scopeRef.current = val;
              setScope(val);
              setStatus({ type: "idle" });
              lastScannedRef.current = null;
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="main">{eventTitle} — main event</SelectItem>
              {activeSubEvents.map((item) => (
                <SelectItem key={item.id} value={item.id ?? ""}>
                  {item.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/30 p-1">
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-all",
              mode === "camera"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Camera className="h-4 w-4" />
            Camera
          </button>
          <button
            type="button"
            onClick={() => setMode("reader")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-all",
              mode === "reader"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Keyboard className="h-4 w-4" />
            Reader
          </button>
        </div>

        {/* Camera mode */}
        {mode === "camera" ? (
          <div
            className="relative overflow-hidden rounded-xl border border-border bg-slate-950"
            style={{ height: "58vh", maxHeight: 520, minHeight: 260 }}
          >
            {/* Video feed */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={cn(
                "h-full w-full object-cover",
                !isCameraOpen && "invisible",
              )}
            />

            {/* Camera closed — tap to start */}
            {!isCameraOpen && !isCameraStarting && (
              <button
                type="button"
                onClick={startCamera}
                className="absolute inset-0 flex flex-col items-center justify-center gap-4 transition-colors hover:bg-white/5"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
                  <Camera className="h-8 w-8 text-white/70" />
                </div>
                <span className="text-sm font-medium text-white/60">
                  Tap to start camera
                </span>
              </button>
            )}

            {/* Starting spinner */}
            {isCameraStarting && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-white/60" />
              </div>
            )}

            {/* Scanning reticle + scope label */}
            {isCameraOpen && status.type === "idle" && !isLoading && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-52 w-52 rounded-2xl border-2 border-white/50 shadow-lg" />
                </div>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white/80">
                    {scopeLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white/80 transition-colors hover:bg-black/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Validating overlay */}
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-10 w-10 animate-spin text-white" />
                  <span className="text-sm font-medium text-white">
                    Validating…
                  </span>
                </div>
              </div>
            )}

            {/* Result overlay */}
            {status.type !== "idle" && !isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                <div className="w-full max-w-xs rounded-xl border border-border bg-background p-5 shadow-2xl">
                  {/* Status icon + headline */}
                  <div className="mb-4 flex items-start gap-3">
                    {status.type === "success" ? (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      </div>
                    ) : isPending ? (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100">
                        <Clock className="h-4 w-4 text-amber-600" />
                      </div>
                    ) : (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100">
                        <AlertCircle className="h-4 w-4 text-rose-600" />
                      </div>
                    )}
                    <div>
                      <p
                        className={cn(
                          "font-display text-sm font-semibold",
                          status.type === "success"
                            ? "text-emerald-700"
                            : isPending
                              ? "text-amber-700"
                              : "text-rose-700",
                        )}
                      >
                        {status.type === "success"
                          ? "Checked in!"
                          : isPending
                            ? "Payment pending"
                            : "Invalid ticket"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {status.message}
                      </p>
                    </div>
                  </div>

                  {/* Attendee info */}
                  {status.details &&
                    (status.type === "success" || isPending) && (
                      <div className="mb-4 space-y-2 rounded-lg bg-muted/50 px-3 py-2.5">
                        {attendeeName && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              Attendee
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-foreground">
                              {attendeeName}
                            </p>
                          </div>
                        )}
                        {attendeeEmail && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              Email
                            </p>
                            <p className="mt-0.5 text-xs text-foreground">
                              {attendeeEmail}
                            </p>
                          </div>
                        )}
                        {resultLabel && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              Ticket
                            </p>
                            <p className="mt-0.5 text-xs text-foreground">
                              {resultLabel}
                            </p>
                          </div>
                        )}
                        {status.details.payment?.method && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              {isPending ? "Amount due" : "Payment"}
                            </p>
                            <p
                              className={cn(
                                "mt-0.5 text-xs",
                                isPending
                                  ? "font-semibold text-amber-700"
                                  : "text-foreground",
                              )}
                            >
                              {isPending
                                ? `Rs ${pendingAmount ?? 0} · pay at event`
                                : `${
                                    status.details.payment.method === "esewa"
                                      ? "eSewa"
                                      : "Pay at event"
                                  } · ${status.details.payment.status ?? "pending"}`}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                  {/* Actions */}
                  {isPending ? (
                    <div className="space-y-2">
                      <Button
                        type="button"
                        className="w-full bg-amber-600 hover:bg-amber-700"
                        disabled={isConfirmingPayment}
                        onClick={confirmPaymentAndCheckIn}
                      >
                        {isConfirmingPayment ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Collecting…
                          </>
                        ) : (
                          `Mark paid${pendingAmount ? ` (Rs ${pendingAmount})` : ""} & check in`
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={isConfirmingPayment}
                        onClick={dismissResult}
                      >
                        Not now
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        className="flex-1"
                        onClick={dismissResult}
                      >
                        Next →
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          dismissResult();
                          stopCamera();
                        }}
                      >
                        Stop
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Reader mode */
          <div className="space-y-4">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-6 text-center">
              <Keyboard className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                Point your barcode / QR reader at the ticket.
                <br />
                The field below captures input automatically.
              </p>
            </div>

            <form onSubmit={handleReaderSubmit}>
              <Input
                ref={readerInputRef}
                autoFocus
                value={readerValue}
                onChange={(e) => setReaderValue(e.target.value)}
                placeholder="Waiting for reader…"
                className="h-14 text-center text-base"
                onBlur={() => {
                  if (mode === "reader") {
                    setTimeout(() => readerInputRef.current?.focus(), 50);
                  }
                }}
              />
            </form>

            {/* Validating */}
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Validating…
              </div>
            )}

            {/* Result card for reader mode */}
            {status.type !== "idle" && !isLoading && (
              <div
                className={cn(
                  "rounded-xl border p-4",
                  status.type === "success"
                    ? "border-emerald-200 bg-emerald-50"
                    : isPending
                      ? "border-amber-200 bg-amber-50"
                      : "border-rose-200 bg-rose-50",
                )}
              >
                <div className="flex items-start gap-3">
                  {status.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : isPending ? (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  )}
                  <div className="min-w-0 flex-1 space-y-3">
                    <p
                      className={cn(
                        "font-semibold",
                        status.type === "success"
                          ? "text-emerald-800"
                          : isPending
                            ? "text-amber-800"
                            : "text-rose-800",
                      )}
                    >
                      {status.type === "success"
                        ? "Checked in!"
                        : isPending
                          ? "Payment pending"
                          : "Invalid ticket"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {status.message}
                    </p>

                    {status.details &&
                      (status.type === "success" || isPending) && (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-background/60 px-3 py-2.5 text-sm">
                          {attendeeName && (
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Attendee
                              </p>
                              <p className="mt-0.5 font-medium text-foreground">
                                {attendeeName}
                              </p>
                            </div>
                          )}
                          {attendeeEmail && (
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Email
                              </p>
                              <p className="mt-0.5 text-foreground">
                                {attendeeEmail}
                              </p>
                            </div>
                          )}
                          {resultLabel && (
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Ticket
                              </p>
                              <p className="mt-0.5 text-foreground">
                                {resultLabel}
                              </p>
                            </div>
                          )}
                          {status.details.payment?.method && (
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                {isPending ? "Amount due" : "Payment"}
                              </p>
                              <p
                                className={cn(
                                  "mt-0.5",
                                  isPending
                                    ? "font-semibold text-amber-700"
                                    : "text-foreground",
                                )}
                              >
                                {isPending
                                  ? `Rs ${pendingAmount ?? 0} · pay at event`
                                  : `${
                                      status.details.payment.method === "esewa"
                                        ? "eSewa"
                                        : "Pay at event"
                                    } · ${status.details.payment.status ?? "pending"}`}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                    {isPending ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700"
                          disabled={isConfirmingPayment}
                          onClick={confirmPaymentAndCheckIn}
                        >
                          {isConfirmingPayment ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Collecting…
                            </>
                          ) : (
                            `Mark paid${pendingAmount ? ` (Rs ${pendingAmount})` : ""} & check in`
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isConfirmingPayment}
                          onClick={dismissResult}
                        >
                          Not now
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={dismissResult}
                        className={cn(
                          status.type === "success"
                            ? ""
                            : "bg-rose-600 hover:bg-rose-700",
                        )}
                      >
                        Next →
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </>
  );
}
