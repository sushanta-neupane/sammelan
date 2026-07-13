/** biome-ignore-all lint/correctness/useUniqueElementIds: ids scoped with useId */
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  ImagePlus,
  Layers,
  ListChecks,
  Loader2,
  type LucideIcon,
  MapPin,
  MonitorPlay,
  Save,
  Ticket,
  Users,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { createEvent } from "@/action/event.action";
import EventDateTimeField from "@/components/events/EventDateTimeField";
import EventLocationPicker from "@/components/events/EventLocationPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TiptapEditor } from "@/components/ui/tiptap-editor";
import type { Coordinates } from "@/lib/location-utils";
import { handlePlanLimitError } from "@/lib/plan-limit";
import type {
  CreateQuestionRequest,
  EventType,
  SubEventScanMode,
} from "@/lib/types/event.types";
import { cn } from "@/lib/utils";
import { isPastDay, toIso } from "@/lib/validation/date-time";

const EVENT_STATUSES = ["draft", "published"] as const;

const steps = [
  {
    number: 1,
    title: "Event Details",
    subtitle: "Name, date, type & location",
  },
  { number: 2, title: "Branding", subtitle: "Images & status" },
  {
    number: 3,
    title: "Registration",
    subtitle: "Access, questions & sub-events",
  },
];

const QUESTION_TYPES: Array<CreateQuestionRequest["type"]> = [
  "text",
  "textarea",
  "radio",
  "checkbox",
  "select",
];

const createEventFormSchema = (allowedPastDates: string[] = []) =>
  z
    .object({
      title: z.string().trim().min(1, "Title is required"),
      description: z.string().trim(),
      eventType: z.enum(["online", "offline"]),
      platform: z.string().trim(),
      location: z.string().trim(),
      startAt: z.string().min(1, "Start date is required"),
      endAt: z.string().min(1, "End date is required"),
      tags: z.string().trim(),
      seoTitle: z.string().trim(),
      seoDescription: z.string().trim(),
      hasCustomRegistrationWindow: z.boolean(),
      registrationStartsAt: z.string(),
      registrationEndsAt: z.string(),
      hasLimitedEntry: z.boolean(),
      maxAttendees: z.union([
        z.literal(""),
        z.coerce.number().int().positive(),
      ]),
      isPaid: z.boolean(),
      price: z.union([z.literal(""), z.coerce.number().int().positive()]),
      status: z.enum(EVENT_STATUSES),
    })
    .superRefine((value, ctx) => {
      const allowPastDate = (fieldValue: string) =>
        allowedPastDates.includes(fieldValue);

      if (
        value.startAt &&
        isPastDay(value.startAt) &&
        !allowPastDate(value.startAt)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Start date cannot be in the past",
          path: ["startAt"],
        });
      }

      if (
        value.endAt &&
        isPastDay(value.endAt) &&
        !allowPastDate(value.endAt)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date cannot be in the past",
          path: ["endAt"],
        });
      }

      const startAt = new Date(value.startAt);
      const endAt = new Date(value.endAt);

      if (
        value.startAt &&
        value.endAt &&
        !Number.isNaN(startAt.getTime()) &&
        !Number.isNaN(endAt.getTime()) &&
        endAt <= startAt
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date must be after the start date",
          path: ["endAt"],
        });
      }

      if (value.eventType === "online" && !value.platform.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Platform is required for online events",
          path: ["platform"],
        });
      }

      if (value.eventType === "offline" && !value.location.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Location is required for offline events",
          path: ["location"],
        });
      }

      if (value.hasCustomRegistrationWindow) {
        if (!value.registrationStartsAt) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Registration start is required",
            path: ["registrationStartsAt"],
          });
        }

        if (!value.registrationEndsAt) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Registration end is required",
            path: ["registrationEndsAt"],
          });
        }

        if (
          value.registrationStartsAt &&
          isPastDay(value.registrationStartsAt) &&
          !allowPastDate(value.registrationStartsAt)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Registration start cannot be in the past",
            path: ["registrationStartsAt"],
          });
        }

        if (
          value.registrationEndsAt &&
          isPastDay(value.registrationEndsAt) &&
          !allowPastDate(value.registrationEndsAt)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Registration end cannot be in the past",
            path: ["registrationEndsAt"],
          });
        }

        const registrationStartsAt = new Date(value.registrationStartsAt);
        const registrationEndsAt = new Date(value.registrationEndsAt);

        if (
          value.registrationStartsAt &&
          value.registrationEndsAt &&
          !Number.isNaN(registrationStartsAt.getTime()) &&
          !Number.isNaN(registrationEndsAt.getTime()) &&
          registrationEndsAt <= registrationStartsAt
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Registration end must be after registration start",
            path: ["registrationEndsAt"],
          });
        }
      }

      if (value.hasLimitedEntry && value.maxAttendees === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter the attendee limit",
          path: ["maxAttendees"],
        });
      }

      if (value.isPaid && value.price === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter the event price",
          path: ["price"],
        });
      }
    });

type FormValues = z.infer<ReturnType<typeof createEventFormSchema>>;

type DraftQuestion = {
  id: string;
  question: string;
  description: string;
  type: CreateQuestionRequest["type"];
  optionsText: string;
  isRequired: boolean;
};

type DraftSubEvent = {
  id: string;
  title: string;
  description: string;
  scanMode: SubEventScanMode;
  isIncluded: boolean;
  price: string;
};

const CREATE_EVENT_DRAFT_KEY = "eventjoy:create-event-draft:v1";
const CREATE_EVENT_IMAGE_DB = "eventjoy-create-event-images";
const CREATE_EVENT_IMAGE_STORE = "images";
const THUMBNAIL_DRAFT_IMAGE_KEY = "thumbnail";
const COVER_DRAFT_IMAGE_KEY = "coverImage";

const DEFAULT_CREATE_EVENT_VALUES: FormValues = {
  title: "",
  description: "",
  eventType: "offline",
  platform: "",
  location: "",
  startAt: "",
  endAt: "",
  tags: "",
  seoTitle: "",
  seoDescription: "",
  hasCustomRegistrationWindow: false,
  registrationStartsAt: "",
  registrationEndsAt: "",
  hasLimitedEntry: false,
  maxAttendees: "",
  isPaid: false,
  price: "",
  status: "draft",
};

type CreateEventDraft = {
  formValues: FormValues;
  step: number;
  questions: DraftQuestion[];
  subEvents: DraftSubEvent[];
  selectedCoordinates: Coordinates | null;
  showAdvancedDetails: boolean;
  questionsEnabled: boolean;
  subEventsEnabled: boolean;
  savedAt: string;
};

const openCreateEventImageDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(CREATE_EVENT_IMAGE_DB, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(CREATE_EVENT_IMAGE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const readDraftImage = async (key: string) => {
  const db = await openCreateEventImageDb();

  return new Promise<File | null>((resolve, reject) => {
    const transaction = db.transaction(CREATE_EVENT_IMAGE_STORE, "readonly");
    const request = transaction.objectStore(CREATE_EVENT_IMAGE_STORE).get(key);

    request.onsuccess = () =>
      resolve((request.result as File | undefined) ?? null);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => db.close();
  });
};

const writeDraftImage = async (key: string, file: File | null) => {
  const db = await openCreateEventImageDb();

  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(CREATE_EVENT_IMAGE_STORE, "readwrite");
    const store = transaction.objectStore(CREATE_EVENT_IMAGE_STORE);
    const request = file ? store.put(file, key) : store.delete(key);

    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

const clearDraftImages = async () => {
  const db = await openCreateEventImageDb();

  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(CREATE_EVENT_IMAGE_STORE, "readwrite");
    const request = transaction.objectStore(CREATE_EVENT_IMAGE_STORE).clear();

    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}

// Lu.ma-style settings row: title left, summary + switch right, expanded fields below.
function ToggleRow({
  icon: Icon,
  label,
  description,
  enabled,
  onToggle,
  summary,
  activeSummary,
  children,
}: {
  icon: LucideIcon;
  label: string;
  description?: string;
  enabled: boolean;
  onToggle: (value: boolean) => void;
  summary?: string;
  activeSummary?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{label}</p>
            {description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-full border border-border/60 bg-muted/30 px-3 py-2 sm:w-72">
          {summary ? (
            <span
              className={cn(
                "truncate text-right text-xs font-semibold",
                enabled ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {summary}
            </span>
          ) : null}
          <Switch checked={enabled} onCheckedChange={onToggle} />
          {activeSummary ? (
            <span
              className={cn(
                "truncate text-xs font-semibold",
                enabled ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {activeSummary}
            </span>
          ) : null}
        </div>
      </div>
      {enabled && children ? (
        <div className="space-y-3 border-t border-border p-4">{children}</div>
      ) : null}
    </div>
  );
}

function CollapsibleSection({
  label,
  description,
  open,
  onToggle,
  children,
}: {
  label: string;
  description?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 p-4 text-left"
        aria-expanded={open}
      >
        <div>
          <p className="text-sm font-semibold text-foreground">{label}</p>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="space-y-4 border-t border-border p-4">{children}</div>
      ) : null}
    </div>
  );
}

function isOptionsType(type: CreateQuestionRequest["type"]) {
  return type === "radio" || type === "checkbox" || type === "select";
}

function parseOptions(raw: string) {
  return raw
    .split("\n")
    .map((value) => value.trim())
    .filter(Boolean);
}

export default function EventjoyCreateEventForm() {
  const uid = useId();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [coverImagePreview, setCoverImagePreview] = useState("");
  const thumbnailPreviewRef = useRef(thumbnailPreview);
  const coverImagePreviewRef = useRef(coverImagePreview);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [subEvents, setSubEvents] = useState<DraftSubEvent[]>([]);
  const [selectedCoordinates, setSelectedCoordinates] =
    useState<Coordinates | null>(null);
  const [showAdvancedDetails, setShowAdvancedDetails] = useState(false);
  const [questionsEnabled, setQuestionsEnabled] = useState(false);
  const [subEventsEnabled, setSubEventsEnabled] = useState(false);

  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    reset,
    setValue,
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(createEventFormSchema()),
    defaultValues: DEFAULT_CREATE_EVENT_VALUES,
    mode: "onSubmit",
  });

  const draftFormValues = useWatch({ control });

  const eventType = useWatch({ control, name: "eventType" });
  const selectedStatus = useWatch({ control, name: "status" });
  const isPaid = useWatch({ control, name: "isPaid" });

  const title = useWatch({ control, name: "title" });
  const startAt = useWatch({ control, name: "startAt" });
  const endAt = useWatch({ control, name: "endAt" });
  const registrationStartsAt = useWatch({
    control,
    name: "registrationStartsAt",
  });
  const registrationEndsAt = useWatch({
    control,
    name: "registrationEndsAt",
  });
  const platform = useWatch({ control, name: "platform" });
  const location = useWatch({ control, name: "location" });
  const price = useWatch({ control, name: "price" });

  const progressPercent = step === 1 ? 33 : step === 2 ? 66 : 100;
  const step1Complete = Boolean(title?.trim());

  useEffect(() => {
    let cancelled = false;

    const restoreDraft = async () => {
      try {
        const rawDraft = window.localStorage.getItem(CREATE_EVENT_DRAFT_KEY);
        if (rawDraft) {
          const draft = JSON.parse(rawDraft) as Partial<CreateEventDraft>;
          reset({
            ...DEFAULT_CREATE_EVENT_VALUES,
            ...(draft.formValues ?? {}),
          });
          setStep(Math.min(3, Math.max(1, Number(draft.step) || 1)));
          setQuestions(Array.isArray(draft.questions) ? draft.questions : []);
          setSubEvents(Array.isArray(draft.subEvents) ? draft.subEvents : []);
          setSelectedCoordinates(draft.selectedCoordinates ?? null);
          setShowAdvancedDetails(Boolean(draft.showAdvancedDetails));
          setQuestionsEnabled(Boolean(draft.questionsEnabled));
          setSubEventsEnabled(Boolean(draft.subEventsEnabled));
        }

        const [storedThumbnail, storedCoverImage] = await Promise.all([
          readDraftImage(THUMBNAIL_DRAFT_IMAGE_KEY),
          readDraftImage(COVER_DRAFT_IMAGE_KEY),
        ]);

        if (cancelled) return;

        if (storedThumbnail) {
          const preview = URL.createObjectURL(storedThumbnail);
          setThumbnailFile(storedThumbnail);
          thumbnailPreviewRef.current = preview;
          setThumbnailPreview(preview);
        }

        if (storedCoverImage) {
          const preview = URL.createObjectURL(storedCoverImage);
          setCoverImageFile(storedCoverImage);
          coverImagePreviewRef.current = preview;
          setCoverImagePreview(preview);
        }
      } catch {
        window.localStorage.removeItem(CREATE_EVENT_DRAFT_KEY);
        await clearDraftImages().catch(() => undefined);
      } finally {
        if (!cancelled) setDraftReady(true);
      }
    };

    restoreDraft();

    return () => {
      cancelled = true;
    };
  }, [reset]);

  useEffect(() => {
    if (!draftReady) return;

    const draft: CreateEventDraft = {
      formValues: {
        ...DEFAULT_CREATE_EVENT_VALUES,
        ...draftFormValues,
      },
      step,
      questions,
      subEvents,
      selectedCoordinates,
      showAdvancedDetails,
      questionsEnabled,
      subEventsEnabled,
      savedAt: new Date().toISOString(),
    };

    window.localStorage.setItem(CREATE_EVENT_DRAFT_KEY, JSON.stringify(draft));
  }, [
    draftReady,
    draftFormValues,
    step,
    questions,
    subEvents,
    selectedCoordinates,
    showAdvancedDetails,
    questionsEnabled,
    subEventsEnabled,
  ]);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewRef.current.startsWith("blob:"))
        URL.revokeObjectURL(thumbnailPreviewRef.current);
      if (coverImagePreviewRef.current.startsWith("blob:"))
        URL.revokeObjectURL(coverImagePreviewRef.current);
    };
  }, []);

  const updatePreview = (
    nextFile: File | null,
    currentPreview: string,
    setFile: (file: File | null) => void,
    setPreview: (value: string) => void,
    previewRef: { current: string },
    storageKey: string,
  ) => {
    if (currentPreview.startsWith("blob:")) URL.revokeObjectURL(currentPreview);
    const nextPreview = nextFile ? URL.createObjectURL(nextFile) : "";
    setFile(nextFile);
    previewRef.current = nextPreview;
    setPreview(nextPreview);
    writeDraftImage(storageKey, nextFile).catch(() => {
      toast.error("Could not save this image for refresh recovery.");
    });
  };

  const addQuestion = () => {
    setQuestions((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        question: "",
        description: "",
        type: "text",
        optionsText: "",
        isRequired: false,
      },
    ]);
  };

  const updateQuestion = (id: string, patch: Partial<DraftQuestion>) => {
    setQuestions((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const removeQuestion = (id: string) => {
    setQuestions((current) => current.filter((item) => item.id !== id));
  };

  const addSubEvent = () => {
    setSubEvents((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        title: "",
        description: "",
        scanMode: "single_use",
        isIncluded: true,
        price: "",
      },
    ]);
  };

  const updateSubEvent = (id: string, patch: Partial<DraftSubEvent>) => {
    setSubEvents((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const removeSubEvent = (id: string) => {
    setSubEvents((current) => current.filter((item) => item.id !== id));
  };

  const onSubmit = async (values: FormValues) => {
    const normalizedQuestions = questions.map((item, index) => ({
      question: item.question.trim(),
      description: item.description.trim(),
      type: item.type,
      options: isOptionsType(item.type)
        ? parseOptions(item.optionsText)
        : undefined,
      isRequired: item.isRequired,
      sortOrder: index + 1,
    }));

    const invalidQuestion = normalizedQuestions.find(
      (item) =>
        !item.question ||
        (isOptionsType(item.type) && (item.options?.length ?? 0) < 2),
    );

    if (invalidQuestion) {
      setStep(3);
      toast.error(
        !invalidQuestion.question
          ? "Each form question needs a question title"
          : "Option-based questions need at least 2 options",
      );
      return;
    }

    const normalizedSubEvents = subEvents.map((item) => ({
      title: item.title.trim(),
      description: item.description.trim(),
      type: "addon" as const,
      scanMode: item.scanMode,
      price: item.isIncluded ? 0 : Number(item.price || 0),
      maxPerRegistration: 1,
      isRequired: false,
      isActive: true,
    }));

    const invalidSubEvent = normalizedSubEvents.find((item) => !item.title);

    if (invalidSubEvent) {
      setStep(3);
      toast.error("Each sub-event needs a title");
      return;
    }

    if (
      subEvents.some((item) => !item.isIncluded && Number(item.price || 0) <= 0)
    ) {
      setStep(3);
      toast.error("Paid sub-events must have a price greater than 0");
      return;
    }

    const payload = new FormData();
    payload.append("title", values.title.trim());
    payload.append("description", values.description.trim());
    payload.append("startAt", toIso(values.startAt));
    payload.append("endAt", toIso(values.endAt));
    payload.append("status", values.status);
    payload.append("isPaid", String(values.isPaid));
    payload.append("price", String(values.isPaid ? values.price || 0 : 0));

    if (values.eventType === "offline") {
      payload.append("location", values.location.trim());
    }

    if (values.hasCustomRegistrationWindow) {
      payload.append(
        "registrationStartsAt",
        toIso(values.registrationStartsAt),
      );
      payload.append("registrationEndsAt", toIso(values.registrationEndsAt));
    }

    if (values.hasLimitedEntry && values.maxAttendees !== "") {
      payload.append("maxAttendees", String(values.maxAttendees));
    }

    payload.append(
      "meta",
      JSON.stringify({
        eventType: values.eventType,
        ...(values.eventType === "online" && values.platform.trim()
          ? { platform: values.platform.trim() }
          : {}),
        ...(values.eventType === "offline" && values.location.trim()
          ? { locationLabel: values.location.trim() }
          : {}),
        ...(values.eventType === "offline" && selectedCoordinates
          ? {
              latitude: selectedCoordinates.latitude,
              longitude: selectedCoordinates.longitude,
            }
          : {}),
        tags: values.tags
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        ...(values.seoTitle.trim() ? { seoTitle: values.seoTitle.trim() } : {}),
        ...(values.seoDescription.trim()
          ? { seoDescription: values.seoDescription.trim() }
          : {}),
      }),
    );

    if (normalizedQuestions.length > 0) {
      payload.append("questions", JSON.stringify(normalizedQuestions));
    }

    if (normalizedSubEvents.length > 0) {
      payload.append("subEvents", JSON.stringify(normalizedSubEvents));
    }

    if (thumbnailFile) payload.append("thumbnail", thumbnailFile);
    if (coverImageFile) payload.append("coverImage", coverImageFile);

    setSubmitting(true);
    try {
      const response = await createEvent(payload);
      if (!response.success) {
        if (!handlePlanLimitError(response)) {
          toast.error(response.message ?? "Failed to create event");
        }
        return;
      }

      const saved = response.data as EventType | undefined;
      toast.success("Event created successfully");
      const eventId = saved?.id;

      if (!eventId) {
        toast.error("Event was created, but the event id was not returned.");
        return;
      }

      window.localStorage.removeItem(CREATE_EVENT_DRAFT_KEY);
      await clearDraftImages().catch(() => undefined);
      router.push(`/events/${eventId}/edit`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      const ok = await trigger([
        "title",
        "eventType",
        "platform",
        "location",
        "startAt",
        "endAt",
      ]);
      if (!ok) return;
    }
    setStep((prev) => Math.min(3, prev + 1));
    window.scrollTo(0, 0);
  };

  const handleBack = () => {
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo(0, 0);
  };

  const handlePublish = () => handleSubmit(onSubmit)();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Button
        variant="ghost"
        className="mb-0 text-muted-foreground"
        onClick={() => router.push("/dashboard")}
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
      </Button>

      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Create Your Event
        </h1>
        <p className="text-muted-foreground mt-1">
          Three quick steps and you&apos;re live. Let&apos;s get started.
        </p>
      </div>

      <div className="space-y-3">
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {steps.map((s) => {
            const isActive = s.number === step;
            const isDone = s.number < step;
            return (
              <button
                key={s.number}
                onClick={() => {
                  if (isDone) {
                    setStep(s.number);
                    window.scrollTo(0, 0);
                  }
                }}
                disabled={!isDone && !isActive}
                type="button"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all flex-1 min-w-0 ${
                  isActive
                    ? "bg-primary/10 border border-primary/30"
                    : isDone
                      ? "bg-muted/50 border border-border cursor-pointer hover:bg-muted"
                      : "bg-transparent border border-transparent opacity-50"
                }`}
              >
                <div
                  className={`w-7 h-7 min-w-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-green-500/20 text-green-500"
                      : isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : s.number}
                </div>
                <div className="hidden sm:block min-w-0">
                  <p
                    className={`text-xs font-semibold truncate ${
                      isActive ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {s.title}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {s.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
        >
          {step === 1 ? (
            <div className="space-y-5">
              <Card>
                <CardContent className="p-6 space-y-5">
                  <div>
                    <h3 className="font-display font-semibold text-base mb-0.5">
                      Basic Info
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      What&apos;s your event called and how will attendees join?
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${uid}-title`}>
                      Event Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`${uid}-title`}
                      placeholder="e.g., Product Launch 2026"
                      className="text-base"
                      {...register("title")}
                    />
                    <FieldError message={errors.title?.message} />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Event Mode</Label>
                      <Controller
                        control={control}
                        name="eventType"
                        render={({ field }) => (
                          <div className="flex gap-2">
                            {[
                              {
                                value: "offline" as const,
                                label: "In-person",
                                icon: MapPin,
                              },
                              {
                                value: "online" as const,
                                label: "Online",
                                icon: MonitorPlay,
                              },
                            ].map((opt) => {
                              const Icon = opt.icon;
                              const isSelected = field.value === opt.value;
                              return (
                                <Button
                                  key={opt.value}
                                  type="button"
                                  variant={isSelected ? "default" : "outline"}
                                  size="sm"
                                  className={isSelected ? "" : "bg-background"}
                                  onClick={() => {
                                    field.onChange(opt.value);
                                    if (opt.value === "online") {
                                      setValue("location", "", {
                                        shouldValidate: true,
                                      });
                                      setSelectedCoordinates(null);
                                    } else {
                                      setValue("platform", "", {
                                        shouldValidate: true,
                                      });
                                    }
                                  }}
                                >
                                  <Icon className="w-4 h-4 mr-2" />
                                  {opt.label}
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`${uid}-place`}>
                        {eventType === "online" ? "Platform" : "Location"}{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      {eventType === "online" ? (
                        <>
                          <Input
                            id={`${uid}-place`}
                            placeholder="Zoom, Google Meet, Microsoft Teams…"
                            className="text-base"
                            {...register("platform")}
                          />
                          <FieldError message={errors.platform?.message} />
                        </>
                      ) : (
                        <>
                          <Input
                            id={`${uid}-place`}
                            placeholder="Kathmandu, Nepal"
                            className="text-base"
                            {...register("location")}
                            onChange={(event) => {
                              setValue("location", event.target.value, {
                                shouldValidate: true,
                              });
                              setSelectedCoordinates(null);
                            }}
                          />
                          <FieldError message={errors.location?.message} />
                        </>
                      )}
                    </div>
                  </div>

                  {eventType === "offline" ? (
                    <EventLocationPicker
                      value={location}
                      coordinates={selectedCoordinates}
                      onSelect={(selection) => {
                        setValue("location", selection.label, {
                          shouldValidate: true,
                        });
                        setSelectedCoordinates({
                          latitude: selection.latitude,
                          longitude: selection.longitude,
                        });
                      }}
                      onClear={() => setSelectedCoordinates(null)}
                    />
                  ) : null}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-5">
                  <div>
                    <h3 className="font-display font-semibold text-base mb-0.5">
                      Date &amp; Time
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      When does your event start and end?
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <EventDateTimeField
                      label="Start"
                      value={startAt}
                      onChange={(value) =>
                        setValue("startAt", value, { shouldValidate: true })
                      }
                      error={errors.startAt?.message}
                    />

                    <EventDateTimeField
                      label="End"
                      value={endAt}
                      onChange={(value) =>
                        setValue("endAt", value, { shouldValidate: true })
                      }
                      error={errors.endAt?.message}
                      minDateValue={startAt}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${uid}-description`}>Description</Label>
                    <Controller
                      control={control}
                      name="description"
                      render={({ field }) => (
                        <TiptapEditor
                          id={`${uid}-description`}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="Share the agenda, speakers, and what attendees can expect..."
                        />
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              <CollapsibleSection
                label="Advanced details"
                description="Tags and SEO metadata — optional."
                open={showAdvancedDetails}
                onToggle={() => setShowAdvancedDetails((v) => !v)}
              >
                <div className="space-y-2">
                  <Label htmlFor={`${uid}-tags`}>Tags</Label>
                  <Input
                    id={`${uid}-tags`}
                    placeholder="technology, startup, networking"
                    {...register("tags")}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`${uid}-seoTitle`}>SEO title</Label>
                    <Input
                      id={`${uid}-seoTitle`}
                      placeholder="Annual Tech Summit 2026"
                      {...register("seoTitle")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${uid}-seoDescription`}>
                      SEO description
                    </Label>
                    <Textarea
                      id={`${uid}-seoDescription`}
                      rows={4}
                      className="resize-none"
                      placeholder="Short search-friendly description for listings and previews."
                      {...register("seoDescription")}
                    />
                  </div>
                </div>
              </CollapsibleSection>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <Card>
                <CardContent className="p-6 space-y-5">
                  <div>
                    <h3 className="font-display font-semibold text-base mb-0.5">
                      Images
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Add a cover image and a thumbnail for listings.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm">Thumbnail</Label>
                      <label
                        htmlFor={`${uid}-thumbnail`}
                        className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl bg-muted/40 px-4 py-6 text-center border border-border"
                      >
                        <ImagePlus className="w-5 h-5 text-muted-foreground" />
                        <p className="mt-3 text-sm font-medium text-foreground">
                          Upload thumbnail
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Used on event cards.
                        </p>
                      </label>
                      <input
                        id={`${uid}-thumbnail`}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          updatePreview(
                            e.target.files?.[0] ?? null,
                            thumbnailPreview,
                            setThumbnailFile,
                            setThumbnailPreview,
                            thumbnailPreviewRef,
                            THUMBNAIL_DRAFT_IMAGE_KEY,
                          )
                        }
                      />
                      {thumbnailPreview ? (
                        <Image
                          src={thumbnailPreview}
                          alt="Thumbnail preview"
                          width={420}
                          height={180}
                          className="mt-3 h-28 w-full rounded-xl object-cover"
                        />
                      ) : null}
                    </div>

                    <div>
                      <Label className="text-sm">Cover image</Label>
                      <label
                        htmlFor={`${uid}-coverImage`}
                        className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl bg-muted/40 px-4 py-6 text-center border border-border"
                      >
                        <ImagePlus className="w-5 h-5 text-muted-foreground" />
                        <p className="mt-3 text-sm font-medium text-foreground">
                          Upload cover
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Used on the event page.
                        </p>
                      </label>
                      <input
                        id={`${uid}-coverImage`}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          updatePreview(
                            e.target.files?.[0] ?? null,
                            coverImagePreview,
                            setCoverImageFile,
                            setCoverImagePreview,
                            coverImagePreviewRef,
                            COVER_DRAFT_IMAGE_KEY,
                          )
                        }
                      />
                      {coverImagePreview ? (
                        <Image
                          src={coverImagePreview}
                          alt="Cover preview"
                          width={420}
                          height={180}
                          className="mt-3 h-28 w-full rounded-xl object-cover"
                        />
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-5">
                  <div>
                    <h3 className="font-display font-semibold text-base mb-0.5">
                      Publishing
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Choose the initial event status.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Controller
                      control={control}
                      name="status"
                      render={({ field }) => (
                        <div className="flex flex-wrap gap-2">
                          {EVENT_STATUSES.map((s) => (
                            <Button
                              key={s}
                              type="button"
                              size="sm"
                              variant={
                                field.value === s ? "default" : "outline"
                              }
                              onClick={() => field.onChange(s)}
                              className="capitalize"
                            >
                              {s}
                            </Button>
                          ))}
                        </div>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-3">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Event options
                </h3>
                <p className="text-xs text-muted-foreground">
                  Enable only what you need — extras stay out of the way until
                  you turn them on.
                </p>
              </div>

              <Controller
                control={control}
                name="isPaid"
                render={({ field }) => (
                  <ToggleRow
                    icon={Ticket}
                    label="Ticket price"
                    description="Charge attendees a registration fee."
                    enabled={field.value}
                    summary="Free"
                    activeSummary="Paid"
                    onToggle={(checked) => {
                      field.onChange(checked);
                      if (!checked) {
                        setValue("price", "", { shouldValidate: true });
                      }
                    }}
                  >
                    <div className="space-y-2">
                      <Label>Price (Rs)</Label>
                      <Controller
                        control={control}
                        name="price"
                        render={({ field: priceField }) => (
                          <Input
                            type="number"
                            min={1}
                            value={priceField.value}
                            onChange={(e) =>
                              priceField.onChange(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            placeholder="1500"
                          />
                        )}
                      />
                      <FieldError
                        message={errors.price?.message as string | undefined}
                      />
                    </div>
                  </ToggleRow>
                )}
              />

              <Controller
                control={control}
                name="hasCustomRegistrationWindow"
                render={({ field }) => (
                  <ToggleRow
                    icon={CalendarClock}
                    label="Custom registration window"
                    description="Open and close registration at specific times."
                    enabled={field.value}
                    summary="Default"
                    activeSummary="Custom"
                    onToggle={(checked) => {
                      field.onChange(checked);
                      if (!checked) {
                        setValue("registrationStartsAt", "");
                        setValue("registrationEndsAt", "");
                      }
                    }}
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <EventDateTimeField
                        label="Registration starts"
                        value={registrationStartsAt}
                        onChange={(value) =>
                          setValue("registrationStartsAt", value, {
                            shouldValidate: true,
                          })
                        }
                        error={errors.registrationStartsAt?.message}
                      />
                      <EventDateTimeField
                        label="Registration ends"
                        value={registrationEndsAt}
                        onChange={(value) =>
                          setValue("registrationEndsAt", value, {
                            shouldValidate: true,
                          })
                        }
                        error={errors.registrationEndsAt?.message}
                        minDateValue={registrationStartsAt}
                      />
                    </div>
                  </ToggleRow>
                )}
              />

              <Controller
                control={control}
                name="hasLimitedEntry"
                render={({ field }) => (
                  <ToggleRow
                    icon={Users}
                    label="Capacity"
                    description="Cap the number of registrations."
                    enabled={field.value}
                    summary="Unlimited"
                    activeSummary="Limited"
                    onToggle={(checked) => {
                      field.onChange(checked);
                      if (!checked) setValue("maxAttendees", "");
                    }}
                  >
                    <div className="space-y-2">
                      <Label>Maximum attendees</Label>
                      <Controller
                        control={control}
                        name="maxAttendees"
                        render={({ field: maxField }) => (
                          <Input
                            type="number"
                            min={1}
                            value={maxField.value}
                            onChange={(e) =>
                              maxField.onChange(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            placeholder="250"
                          />
                        )}
                      />
                      <FieldError message={errors.maxAttendees?.message} />
                    </div>
                  </ToggleRow>
                )}
              />

              <ToggleRow
                icon={ListChecks}
                label="Registration questions"
                description="Collect extra info from attendees at signup."
                enabled={questionsEnabled}
                summary={questions.length > 0 ? `${questions.length}` : "None"}
                activeSummary="Questions"
                onToggle={(checked) => {
                  setQuestionsEnabled(checked);
                  if (checked && questions.length === 0) {
                    addQuestion();
                  } else if (!checked) {
                    setQuestions([]);
                  }
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    {questions.length} question
                    {questions.length === 1 ? "" : "s"} added.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addQuestion}
                  >
                    <ArrowRight className="mr-2 h-4 w-4" />
                    Add question
                  </Button>
                </div>

                {questions.length === 0 ? (
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-5 text-sm text-muted-foreground">
                    No questions yet — add your first one.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {questions.map((question, index) => (
                      <div
                        key={question.id}
                        className="space-y-4 rounded-xl border border-border p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-foreground">
                            Question {index + 1}
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeQuestion(question.id)}
                          >
                            Remove
                          </Button>
                        </div>

                        <div className="space-y-2">
                          <Label>Question</Label>
                          <Input
                            value={question.question}
                            onChange={(e) =>
                              updateQuestion(question.id, {
                                question: e.target.value,
                              })
                            }
                            placeholder="e.g., Dietary preference"
                          />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Type</Label>
                            <Select
                              value={question.type}
                              onValueChange={(val) =>
                                updateQuestion(question.id, {
                                  type: val as CreateQuestionRequest["type"],
                                  optionsText: isOptionsType(
                                    val as CreateQuestionRequest["type"],
                                  )
                                    ? question.optionsText
                                    : "",
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {QUESTION_TYPES.map((type) => (
                                  <SelectItem key={type} value={type}>
                                    {type}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Input
                              value={question.description}
                              onChange={(e) =>
                                updateQuestion(question.id, {
                                  description: e.target.value,
                                })
                              }
                              placeholder="Optional helper text"
                            />
                          </div>
                        </div>

                        {isOptionsType(question.type) ? (
                          <div className="space-y-2">
                            <Label>Options</Label>
                            <Textarea
                              value={question.optionsText}
                              onChange={(e) =>
                                updateQuestion(question.id, {
                                  optionsText: e.target.value,
                                })
                              }
                              placeholder={
                                "One option per line\nVegetarian\nVegan"
                              }
                              className="min-h-24 resize-none"
                            />
                          </div>
                        ) : null}

                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={question.isRequired}
                            onChange={(e) =>
                              updateQuestion(question.id, {
                                isRequired: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          Required
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </ToggleRow>

              <ToggleRow
                icon={Layers}
                label="Sub-events"
                description="Included add-ons or paid extras inside this event."
                enabled={subEventsEnabled}
                summary={subEvents.length > 0 ? `${subEvents.length}` : "None"}
                activeSummary="Sub-events"
                onToggle={(checked) => {
                  setSubEventsEnabled(checked);
                  if (checked && subEvents.length === 0) {
                    addSubEvent();
                  } else if (!checked) {
                    setSubEvents([]);
                  }
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    {subEvents.length} sub-event
                    {subEvents.length === 1 ? "" : "s"} added.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addSubEvent}
                  >
                    <ArrowRight className="mr-2 h-4 w-4" />
                    Add sub-event
                  </Button>
                </div>

                {subEvents.length === 0 ? (
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-5 text-sm text-muted-foreground">
                    No sub-events yet — add your first one.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {subEvents.map((subEvent, index) => (
                      <div
                        key={subEvent.id}
                        className="space-y-4 rounded-xl border border-border p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-foreground">
                            Sub-event {index + 1}
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSubEvent(subEvent.id)}
                          >
                            Remove
                          </Button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Title</Label>
                            <Input
                              value={subEvent.title}
                              onChange={(e) =>
                                updateSubEvent(subEvent.id, {
                                  title: e.target.value,
                                })
                              }
                              placeholder="VIP pass"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>QR mode</Label>
                            <div className="flex gap-2">
                              {(
                                [
                                  {
                                    value: "single_use",
                                    label: "Single use",
                                  },
                                  {
                                    value: "multi_use",
                                    label: "Multiple use",
                                  },
                                ] as const
                              ).map((option) => (
                                <Button
                                  key={option.value}
                                  type="button"
                                  size="sm"
                                  variant={
                                    subEvent.scanMode === option.value
                                      ? "default"
                                      : "outline"
                                  }
                                  onClick={() =>
                                    updateSubEvent(subEvent.id, {
                                      scanMode: option.value,
                                    })
                                  }
                                >
                                  {option.label}
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Description</Label>
                          <Textarea
                            value={subEvent.description}
                            onChange={(e) =>
                              updateSubEvent(subEvent.id, {
                                description: e.target.value,
                              })
                            }
                            placeholder="Short supporting line for this sub-event."
                            className="min-h-24 resize-none"
                          />
                        </div>

                        <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                Included in main event
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Turn this off if the sub-event should be a paid
                                extra.
                              </p>
                            </div>
                            <Switch
                              checked={subEvent.isIncluded}
                              onCheckedChange={(checked) =>
                                updateSubEvent(subEvent.id, {
                                  isIncluded: checked,
                                  price: checked ? "" : subEvent.price,
                                })
                              }
                            />
                          </div>

                          {!subEvent.isIncluded ? (
                            <div className="max-w-xs space-y-2">
                              <Label>Price</Label>
                              <Input
                                type="number"
                                min={1}
                                value={subEvent.price}
                                onChange={(e) =>
                                  updateSubEvent(subEvent.id, {
                                    price: e.target.value,
                                  })
                                }
                                placeholder="250"
                              />
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ToggleRow>

              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-display font-semibold text-base">
                    Ready to publish?
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Quick summary of your event:
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">Event</p>
                      <p className="font-medium truncate">{title || "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Mode</p>
                      <p className="font-medium capitalize">{eventType}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Starts</p>
                      <p className="font-medium">
                        {startAt ? startAt.split("T")[0] : "Not set"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Status</p>
                      <p className="font-medium capitalize">{selectedStatus}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Pricing</p>
                      <p className="font-medium">
                        {isPaid ? `Paid: Rs ${price || 0}` : "Free"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Place</p>
                      <p className="font-medium truncate">
                        {eventType === "online"
                          ? platform || "—"
                          : location || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Cover</p>
                      <p className="font-medium">
                        {coverImagePreview ? "Uploaded" : "None"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Questions</p>
                      <p className="font-medium">{questions.length}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">
                        Sub-events
                      </p>
                      <p className="font-medium">{subEvents.length}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Badge variant="secondary" className="capitalize">
                      {step1Complete ? "Details complete" : "Missing title"}
                    </Badge>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setStep(1)}
                    >
                      Edit details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>

      <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-2 pb-8">
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={handleBack}
          disabled={step === 1}
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        <div className="flex items-center gap-3">
          {step < 3 ? (
            <Button
              type="button"
              className="w-full sm:w-auto"
              onClick={handleNext}
              disabled={step === 1 && !step1Complete}
            >
              Next: {steps[step]?.title} <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              type="button"
              className="px-6 w-full sm:w-auto"
              onClick={handlePublish}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Publishing…
                </>
              ) : (
                <>
                  Publish Event <Check className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          )}

          {submitting ? (
            <Button
              type="button"
              variant="ghost"
              disabled
              className="hidden sm:inline-flex"
            >
              <Save className="w-4 h-4 mr-2" /> Saving
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
