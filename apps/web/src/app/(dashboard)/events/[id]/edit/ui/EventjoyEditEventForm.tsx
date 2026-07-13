/** biome-ignore-all lint/correctness/useUniqueElementIds: ids scoped with useId */
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  MonitorPlay,
  Save,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { updateEvent } from "@/action/event.action";
import EventDateTimeField from "@/components/events/EventDateTimeField";
import EventLocationPicker from "@/components/events/EventLocationPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TiptapEditor } from "@/components/ui/tiptap-editor";
import type { Coordinates } from "@/lib/location-utils";
import type { EventType } from "@/lib/types/event.types";
import { isPastDay, toIso } from "@/lib/validation/date-time";

const EVENT_STATUSES = [
  "draft",
  "published",
  "cancelled",
  "completed",
] as const;

const steps = [
  {
    number: 1,
    title: "Event Details",
    subtitle: "Name, date, type & location",
  },
  { number: 2, title: "Branding", subtitle: "Images & status" },
  { number: 3, title: "Registration", subtitle: "Window & capacity settings" },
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

const toDatetimeLocal = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}

export default function EventjoyEditEventForm({
  eventId,
  initialEvent,
}: {
  eventId: string;
  initialEvent: EventType;
}) {
  const uid = useId();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(
    initialEvent.thumbnail || "",
  );
  const [coverImagePreview, setCoverImagePreview] = useState(
    initialEvent.coverImage || "",
  );
  const thumbnailPreviewRef = useRef(thumbnailPreview);
  const coverImagePreviewRef = useRef(coverImagePreview);
  const [selectedCoordinates, setSelectedCoordinates] =
    useState<Coordinates | null>(
      typeof initialEvent.meta?.latitude === "number" &&
        typeof initialEvent.meta?.longitude === "number"
        ? {
            latitude: initialEvent.meta.latitude,
            longitude: initialEvent.meta.longitude,
          }
        : null,
    );

  const initialStartAt = toDatetimeLocal(initialEvent.startAt);
  const initialEndAt = toDatetimeLocal(initialEvent.endAt);
  const initialRegistrationStartsAt = toDatetimeLocal(
    initialEvent.registrationStartsAt,
  );
  const initialRegistrationEndsAt = toDatetimeLocal(
    initialEvent.registrationEndsAt,
  );
  const allowedPastDates = [
    initialStartAt,
    initialEndAt,
    initialRegistrationStartsAt,
    initialRegistrationEndsAt,
  ].filter(Boolean);

  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    setValue,
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(createEventFormSchema(allowedPastDates)),
    defaultValues: {
      title: initialEvent.title ?? "",
      description: initialEvent.description ?? "",
      eventType: initialEvent.meta?.eventType ?? "offline",
      platform: initialEvent.meta?.platform ?? "",
      location: initialEvent.location ?? "",
      startAt: initialStartAt,
      endAt: initialEndAt,
      tags: (initialEvent.meta?.tags ?? []).join(", "),
      seoTitle: initialEvent.meta?.seoTitle ?? "",
      seoDescription: initialEvent.meta?.seoDescription ?? "",
      hasCustomRegistrationWindow: Boolean(
        initialEvent.registrationStartsAt || initialEvent.registrationEndsAt,
      ),
      registrationStartsAt: initialRegistrationStartsAt,
      registrationEndsAt: initialRegistrationEndsAt,
      hasLimitedEntry: typeof initialEvent.maxAttendees === "number",
      maxAttendees: initialEvent.maxAttendees ?? "",
      isPaid: Boolean(initialEvent.isPaid),
      price: initialEvent.isPaid ? (initialEvent.price ?? "") : "",
      status: (initialEvent.status as FormValues["status"]) ?? "draft",
    },
    mode: "onSubmit",
  });

  const eventType = useWatch({ control, name: "eventType" });
  const selectedStatus = useWatch({ control, name: "status" });
  const hasCustomRegistrationWindow = useWatch({
    control,
    name: "hasCustomRegistrationWindow",
  });
  const hasLimitedEntry = useWatch({ control, name: "hasLimitedEntry" });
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

  const progressPercent = step === 1 ? 33 : step === 2 ? 66 : 100;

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
  ) => {
    if (currentPreview.startsWith("blob:")) URL.revokeObjectURL(currentPreview);
    const nextPreview = nextFile ? URL.createObjectURL(nextFile) : "";
    setFile(nextFile);
    previewRef.current = nextPreview;
    setPreview(nextPreview);
  };

  const onSubmit = async (values: FormValues) => {
    const payload = new FormData();
    payload.append("title", values.title.trim());
    payload.append("description", values.description.trim());
    payload.append("startAt", toIso(values.startAt));
    payload.append("endAt", toIso(values.endAt));

    if (values.eventType === "offline")
      payload.append("location", values.location.trim());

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

    payload.append("isPaid", String(values.isPaid));
    payload.append("price", String(values.isPaid ? values.price || 0 : 0));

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

    payload.append("status", values.status);

    if (thumbnailFile) payload.append("thumbnail", thumbnailFile);
    if (coverImageFile) payload.append("coverImage", coverImageFile);

    setSubmitting(true);
    try {
      const response = await updateEvent(eventId, payload);
      if (!response.success) {
        toast.error(response.message ?? "Failed to update event");
        return;
      }
      toast.success("Event updated successfully");
      router.push(`/events/${eventId}/manage`);
      router.refresh();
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

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Button variant="ghost" className="mb-0 text-muted-foreground" asChild>
        <Link href={`/events/${eventId}/manage`}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Manage
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Edit Event
        </h1>
        <p className="mt-1 text-muted-foreground">
          Update details for{" "}
          <span className="font-semibold text-foreground">
            {initialEvent.title}
          </span>
          .
        </p>
      </div>

      <div className="space-y-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-primary"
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
                type="button"
                onClick={() => {
                  if (isDone) setStep(s.number);
                }}
                disabled={!isDone && !isActive}
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left transition-all ${
                  isActive
                    ? "border border-primary/30 bg-primary/10"
                    : isDone
                      ? "cursor-pointer border border-border bg-muted/50 hover:bg-muted"
                      : "border border-transparent bg-transparent opacity-50"
                }`}
              >
                <div
                  className={`flex h-7 w-7 min-w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-green-500/20 text-green-600"
                      : isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : s.number}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p
                    className={`truncate text-xs font-semibold ${
                      isActive ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {s.title}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {s.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h3 className="mb-0.5 text-base font-display font-semibold">
                        Basic Info
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Name, mode, and location details.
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

                    <div className="grid gap-4 sm:grid-cols-2">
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
                                    className={
                                      isSelected ? "" : "bg-background"
                                    }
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
                                    <Icon className="mr-2 h-4 w-4" />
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
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h3 className="mb-0.5 text-base font-display font-semibold">
                        Date &amp; Time
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        When does your event start and end?
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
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

                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                      <div className="space-y-2">
                        <Label>Event access</Label>
                        <Controller
                          control={control}
                          name="isPaid"
                          render={({ field }) => (
                            <div className="flex gap-2">
                              {[
                                { value: false, label: "Free" },
                                { value: true, label: "Paid" },
                              ].map((opt) => {
                                const isSelected = field.value === opt.value;
                                return (
                                  <Button
                                    key={String(opt.value)}
                                    type="button"
                                    variant={isSelected ? "default" : "outline"}
                                    size="sm"
                                    className={
                                      isSelected ? "" : "bg-background"
                                    }
                                    onClick={() => {
                                      field.onChange(opt.value);
                                      if (!opt.value) {
                                        setValue("price", "", {
                                          shouldValidate: true,
                                        });
                                      }
                                    }}
                                  >
                                    {opt.label}
                                  </Button>
                                );
                              })}
                            </div>
                          )}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`${uid}-price`}>
                          Price{" "}
                          {isPaid ? (
                            <span className="text-destructive">*</span>
                          ) : null}
                        </Label>
                        <Input
                          id={`${uid}-price`}
                          type="number"
                          min={1}
                          placeholder={isPaid ? "1500" : "0"}
                          disabled={!isPaid}
                          {...register("price")}
                        />
                        <FieldError
                          message={errors.price?.message as string | undefined}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h3 className="mb-0.5 text-base font-display font-semibold">
                        Event Details Metadata
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Tags and SEO details attached to this event.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`${uid}-tags`}>Tags</Label>
                      <Input
                        id={`${uid}-tags`}
                        placeholder="music, tech, meetup"
                        {...register("tags")}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`${uid}-seo-title`}>SEO title</Label>
                        <Input
                          id={`${uid}-seo-title`}
                          placeholder="Short page title"
                          {...register("seoTitle")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`${uid}-seo-desc`}>
                          SEO description
                        </Label>
                        <Input
                          id={`${uid}-seo-desc`}
                          placeholder="Meta description"
                          {...register("seoDescription")}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <Card>
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h3 className="mb-0.5 text-base font-display font-semibold">
                        Images
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Update your event thumbnails and cover images.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Thumbnail</Label>
                        <div className="relative overflow-hidden rounded-2xl border border-border bg-muted/30">
                          <div className="relative h-40 w-full">
                            {thumbnailPreview ? (
                              <Image
                                src={thumbnailPreview}
                                alt="Thumbnail preview"
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                                No thumbnail
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-3 p-4">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                document
                                  .getElementById(`${uid}-thumbnail`)
                                  ?.click()
                              }
                            >
                              <ImagePlus className="mr-2 h-4 w-4" />
                              Replace
                            </Button>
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
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Cover image</Label>
                        <div className="relative overflow-hidden rounded-2xl border border-border bg-muted/30">
                          <div className="relative h-40 w-full">
                            {coverImagePreview ? (
                              <Image
                                src={coverImagePreview}
                                alt="Cover preview"
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                                No cover image
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-3 p-4">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                document.getElementById(`${uid}-cover`)?.click()
                              }
                            >
                              <ImagePlus className="mr-2 h-4 w-4" />
                              Replace
                            </Button>
                            <input
                              id={`${uid}-cover`}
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
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h3 className="mb-0.5 text-base font-display font-semibold">
                        Publishing
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Update the current event status.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Status</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {EVENT_STATUSES.map((status) => (
                          <Button
                            key={status}
                            type="button"
                            size="sm"
                            variant={
                              selectedStatus === status ? "default" : "outline"
                            }
                            onClick={() =>
                              setValue("status", status, {
                                shouldValidate: true,
                              })
                            }
                          >
                            {selectedStatus === status ? (
                              <Check className="mr-2 h-4 w-4" />
                            ) : null}
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-5">
                <Card>
                  <CardContent className="space-y-5 p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div>
                        <h3 className="mb-0.5 text-base font-display font-semibold">
                          Registration window
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Limit when registrations are open.
                        </p>
                      </div>
                      <Controller
                        control={control}
                        name="hasCustomRegistrationWindow"
                        render={({ field }) => (
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        )}
                      />
                    </div>

                    {hasCustomRegistrationWindow ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <EventDateTimeField
                          label="Registration start"
                          value={registrationStartsAt}
                          onChange={(value) =>
                            setValue("registrationStartsAt", value, {
                              shouldValidate: true,
                            })
                          }
                          error={errors.registrationStartsAt?.message}
                        />
                        <EventDateTimeField
                          label="Registration end"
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
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Registration stays open by default.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-5 p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div>
                        <h3 className="mb-0.5 text-base font-display font-semibold">
                          Capacity
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Limit the number of attendees.
                        </p>
                      </div>
                      <Controller
                        control={control}
                        name="hasLimitedEntry"
                        render={({ field }) => (
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        )}
                      />
                    </div>

                    {hasLimitedEntry ? (
                      <div className="max-w-sm space-y-2">
                        <Label>Max attendees</Label>
                        <Input
                          type="number"
                          min={1}
                          {...register("maxAttendees")}
                        />
                        <FieldError
                          message={
                            errors.maxAttendees?.message as string | undefined
                          }
                        />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No attendee limit.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-4 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Summary
                        </p>
                        <p className="mt-2 truncate text-lg font-display font-bold text-foreground">
                          {title?.trim() || "Untitled event"}
                        </p>
                      </div>
                      <Badge className="rounded-full" variant="secondary">
                        {eventType === "online"
                          ? `Online · ${platform?.trim() || "Platform TBD"}`
                          : `In-person · ${location?.trim() || "Location TBD"}`}
                      </Badge>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-border bg-muted/30 p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Start
                        </p>
                        <p className="mt-2 font-medium">
                          {startAt ? startAt.split("T")[0] : "Not set"}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-border bg-muted/30 p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          End
                        </p>
                        <p className="mt-2 font-medium">
                          {endAt ? endAt.split("T")[0] : "Not set"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={handleBack}
              disabled={step === 1 || submitting}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            {step < 3 ? (
              <Button
                type="button"
                className="rounded-full"
                onClick={handleNext}
                disabled={submitting}
              >
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : null}
          </div>

          <Button type="submit" className="rounded-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
