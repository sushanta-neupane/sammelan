/** biome-ignore-all lint/correctness/useUniqueElementIds: input ids are scoped with useId */
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  ImagePlus,
  MapPin,
  MonitorPlay,
  Save,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { createEvent, updateEvent } from "@/action/event.action";
import { TiptapEditor } from "@/components/ui/tiptap-editor";
import { handlePlanLimitError } from "@/lib/plan-limit";
import type { EventType } from "@/lib/types/event.types";

const EVENT_STATUSES = [
  "draft",
  "published",
  "cancelled",
  "completed",
] as const;

const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim(),
    eventType: z.enum(["online", "offline"]),
    platform: z.string().trim(),
    meetingUrl: z.string().trim(),
    meetingPasscode: z.string().trim(),
    meetingNotes: z.string().trim(),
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
    maxAttendees: z.union([z.literal(""), z.coerce.number().int().positive()]),
    isPaid: z.boolean(),
    price: z.union([z.literal(""), z.coerce.number().int().positive()]),
    status: z.enum(EVENT_STATUSES),
  })
  .superRefine((value, ctx) => {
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

    if (value.eventType === "online") {
      if (!value.platform.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Platform is required for online events",
          path: ["platform"],
        });
      }

      const meetingUrlTrimmed = value.meetingUrl.trim();
      if (!meetingUrlTrimmed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Meeting link is required for online events",
          path: ["meetingUrl"],
        });
      } else {
        try {
          // eslint-disable-next-line no-new
          new URL(meetingUrlTrimmed);
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Enter a valid meeting URL (https://...)",
            path: ["meetingUrl"],
          });
        }
      }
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

type FormValues = z.infer<typeof eventFormSchema>;

type EventFormProps = {
  initialData?: Partial<EventType> & { id?: string };
  onSuccess?: (event: EventType | null) => void;
  onError?: (message: string) => void;
  submitLabel?: string;
  redirectOnSuccess?: string;
  showHeader?: boolean;
};

const inputClassName =
  "w-full rounded-xl bg-white px-0 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:text-slate-950";

const toDatetimeLocal = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toIso = (value: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

const buildDefaultValues = (
  initialData?: Partial<EventType> & { id?: string },
): FormValues => {
  const eventType = initialData?.meta?.eventType ?? "offline";

  return {
    title: initialData?.title ?? "",
    description: initialData?.description ?? "",
    eventType,
    platform: initialData?.meta?.platform ?? "",
    meetingUrl: initialData?.meta?.meetingUrl ?? "",
    meetingPasscode: initialData?.meta?.meetingPasscode ?? "",
    meetingNotes: initialData?.meta?.meetingNotes ?? "",
    location: eventType === "offline" ? (initialData?.location ?? "") : "",
    startAt: toDatetimeLocal(initialData?.startAt),
    endAt: toDatetimeLocal(initialData?.endAt),
    tags: (initialData?.meta?.tags ?? []).join(", "),
    seoTitle: initialData?.meta?.seoTitle ?? "",
    seoDescription: initialData?.meta?.seoDescription ?? "",
    hasCustomRegistrationWindow: Boolean(
      initialData?.registrationStartsAt || initialData?.registrationEndsAt,
    ),
    registrationStartsAt: toDatetimeLocal(initialData?.registrationStartsAt),
    registrationEndsAt: toDatetimeLocal(initialData?.registrationEndsAt),
    hasLimitedEntry: typeof initialData?.maxAttendees === "number",
    maxAttendees: initialData?.maxAttendees ?? "",
    isPaid: Boolean(initialData?.isPaid),
    price: initialData?.isPaid ? (initialData?.price ?? "") : "",
    status: (initialData?.status as FormValues["status"]) ?? "draft",
  };
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium text-red-500">{message}</p>;
}

function FieldLabel({ label, helper }: { label: string; helper?: string }) {
  return (
    <div className="mb-2">
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
    </div>
  );
}

export default function EventForm({
  initialData,
  onSuccess,
  onError,
  submitLabel,
  redirectOnSuccess,
  showHeader = true,
}: EventFormProps) {
  const router = useRouter();
  const uid = useId();
  const isEdit = Boolean(initialData?.id);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: buildDefaultValues(initialData),
  });

  const eventType = useWatch({ control, name: "eventType" }) ?? "offline";
  const hasCustomRegistrationWindow =
    useWatch({ control, name: "hasCustomRegistrationWindow" }) ?? false;
  const hasLimitedEntry =
    useWatch({ control, name: "hasLimitedEntry" }) ?? false;
  const isPaid = useWatch({ control, name: "isPaid" }) ?? false;
  const selectedStatus = useWatch({ control, name: "status" }) ?? "draft";

  const [submitting, setSubmitting] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(
    initialData?.thumbnail ?? "",
  );
  const [coverImagePreview, setCoverImagePreview] = useState(
    initialData?.coverImage ?? "",
  );
  const thumbnailPreviewRef = useRef(thumbnailPreview);
  const coverImagePreviewRef = useRef(coverImagePreview);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(thumbnailPreviewRef.current);
      }

      if (coverImagePreviewRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(coverImagePreviewRef.current);
      }
    };
  }, []);

  const updatePreview = (
    nextFile: File | null,
    currentPreview: string,
    setFile: (file: File | null) => void,
    setPreview: (value: string) => void,
    fallbackPreview: string,
    previewRef: { current: string },
  ) => {
    if (currentPreview.startsWith("blob:")) {
      URL.revokeObjectURL(currentPreview);
    }

    const nextPreview = nextFile
      ? URL.createObjectURL(nextFile)
      : fallbackPreview;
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
    payload.append("status", values.status);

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

    payload.append("isPaid", String(values.isPaid));
    payload.append("price", String(values.isPaid ? values.price || 0 : 0));

    payload.append(
      "meta",
      JSON.stringify({
        eventType: values.eventType,
        ...(values.eventType === "online"
          ? {
              ...(values.platform.trim()
                ? { platform: values.platform.trim() }
                : {}),
              meetingUrl: values.meetingUrl.trim(),
              ...(values.meetingPasscode.trim()
                ? { meetingPasscode: values.meetingPasscode.trim() }
                : {}),
              ...(values.meetingNotes.trim()
                ? { meetingNotes: values.meetingNotes.trim() }
                : {}),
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

    if (thumbnailFile) {
      payload.append("thumbnail", thumbnailFile);
    }

    if (coverImageFile) {
      payload.append("coverImage", coverImageFile);
    }

    setSubmitting(true);

    try {
      const response =
        isEdit && initialData?.id
          ? await updateEvent(initialData.id, payload)
          : await createEvent(payload);

      if (!response.success) {
        const message = response.message ?? "Failed to save event";
        if (!handlePlanLimitError(response)) {
          toast.error(message);
        }
        onError?.(message);
        return;
      }

      const savedEvent = response.data;
      toast.success(
        isEdit ? "Event updated successfully" : "Event created successfully",
      );
      onSuccess?.(savedEvent ?? null);

      const targetEventId = savedEvent?.id ?? initialData?.id;

      if (!targetEventId) {
        toast.error("Event was saved, but the event id was not returned.");
        return;
      }

      const nextUrl = redirectOnSuccess ?? `/events/${targetEventId}/manage`;

      if (nextUrl) {
        router.replace(nextUrl);
        router.refresh();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      toast.error(message);
      onError?.(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#f4f5fb] py-6 md:py-8">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        {showHeader ? (
          <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.26em] text-slate-400">
                Event Setup
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
                {isEdit ? "Update event details" : "Create a new event"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Start with the core event information. The rest of the workspace
                unlocks after this event is created.
              </p>
            </div>
          </div>
        ) : null}

        <div>
          <form onSubmit={handleSubmit(onSubmit)} className="bg-transparent">
            <div className="flex flex-col gap-3 py-2 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                  <CalendarDays size={18} />
                </span>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                    Event details
                  </h2>
                  <p className="text-sm text-slate-500">
                    Clear fields for the first setup step.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {submitting
                  ? "Saving..."
                  : (submitLabel ?? (isEdit ? "Save changes" : "Create event"))}
              </button>
            </div>

            <div className="space-y-8 py-4">
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
                <div className="space-y-5">
                  <div>
                    <FieldLabel
                      label="Title"
                      helper="Public name shown across event cards and detail pages."
                    />
                    <input
                      id={`${uid}-title`}
                      {...register("title")}
                      placeholder="Annual Tech Summit 2026"
                      className={`${inputClassName} border-b border-slate-200`}
                    />
                    <FieldError message={errors.title?.message} />
                  </div>

                  <div>
                    <FieldLabel
                      label="Description"
                      helper="Give attendees a clear summary of what this event is about."
                    />
                    <Controller
                      control={control}
                      name="description"
                      render={({ field }) => (
                        <TiptapEditor
                          id={`${uid}-description`}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="Describe the event agenda, experience, speakers, or outcomes."
                          className="border-b border-slate-200 shadow-none"
                        />
                      )}
                    />
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <FieldLabel
                        label="Event type"
                        helper="Choose how attendees will join."
                      />
                      <Controller
                        control={control}
                        name="eventType"
                        render={({ field }) => (
                          <div className="flex gap-2">
                            {[
                              {
                                value: "online",
                                label: "Online",
                                icon: MonitorPlay,
                              },
                              {
                                value: "offline",
                                label: "Offline",
                                icon: MapPin,
                              },
                            ].map((option) => {
                              const Icon = option.icon;

                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => field.onChange(option.value)}
                                  className={`rounded-xl px-4 py-2.5 text-left text-sm transition ${
                                    field.value === option.value
                                      ? "bg-slate-900 text-white"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <Icon size={16} />
                                    <span className="font-medium">
                                      {option.label}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        label={eventType === "online" ? "Platform" : "Location"}
                        helper={
                          eventType === "online"
                            ? "Example: Zoom, Google Meet, Microsoft Teams."
                            : "Venue name, city, or full address."
                        }
                      />
                      {eventType === "online" ? (
                        <>
                          <input
                            id={`${uid}-platform`}
                            {...register("platform")}
                            placeholder="Zoom"
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                          <FieldError message={errors.platform?.message} />
                        </>
                      ) : (
                        <>
                          <input
                            id={`${uid}-location`}
                            {...register("location")}
                            placeholder="Kathmandu, Nepal"
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                          <FieldError message={errors.location?.message} />
                        </>
                      )}
                    </div>
                  </div>

                  {eventType === "online" ? (
                    <div className="space-y-5 rounded-2xl bg-slate-50 px-4 py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Online joining details
                      </p>

                      <div>
                        <FieldLabel
                          label="Meeting link"
                          helper="The join link sent to attendees by email. Free attendees get it on registration; paid attendees get it only after payment."
                        />
                        <input
                          id={`${uid}-meetingUrl`}
                          type="url"
                          {...register("meetingUrl")}
                          placeholder="https://zoom.us/j/123456789"
                          className={`${inputClassName} border-b border-slate-200`}
                        />
                        <FieldError message={errors.meetingUrl?.message} />
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <FieldLabel
                            label="Passcode (optional)"
                            helper="Sent only to confirmed attendees alongside the link."
                          />
                          <input
                            id={`${uid}-meetingPasscode`}
                            {...register("meetingPasscode")}
                            placeholder="e.g. 824571"
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                        </div>

                        <div>
                          <FieldLabel
                            label="Notes (optional)"
                            helper="Anything else attendees should know before joining."
                          />
                          <input
                            id={`${uid}-meetingNotes`}
                            {...register("meetingNotes")}
                            placeholder="Join 5 minutes early..."
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                        </div>
                      </div>

                      <p className="text-xs text-slate-500">
                        Online events skip QR tickets, sub-events, and check-in.
                        Paid online events accept eSewa only — pay-at-event is
                        disabled.
                      </p>
                    </div>
                  ) : null}

                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <FieldLabel label="Start date" />
                      <input
                        id={`${uid}-startAt`}
                        type="datetime-local"
                        {...register("startAt")}
                        className={`${inputClassName} border-b border-slate-200`}
                      />
                      <FieldError message={errors.startAt?.message} />
                    </div>

                    <div>
                      <FieldLabel label="End date" />
                      <input
                        id={`${uid}-endAt`}
                        type="datetime-local"
                        {...register("endAt")}
                        className={`${inputClassName} border-b border-slate-200`}
                      />
                      <FieldError message={errors.endAt?.message} />
                    </div>
                  </div>

                  <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
                    <div>
                      <FieldLabel
                        label="Event access"
                        helper="Choose whether this main event is free or has a paid entry fee."
                      />
                      <Controller
                        control={control}
                        name="isPaid"
                        render={({ field }) => (
                          <div className="flex gap-2">
                            {[
                              { value: false, label: "Free" },
                              { value: true, label: "Paid" },
                            ].map((option) => (
                              <button
                                key={String(option.value)}
                                type="button"
                                onClick={() => {
                                  field.onChange(option.value);
                                  if (!option.value) {
                                    setValue("price", "", {
                                      shouldValidate: true,
                                    });
                                  }
                                }}
                                className={`rounded-xl px-4 py-2.5 text-left text-sm transition ${
                                  field.value === option.value
                                    ? "bg-slate-900 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                <span className="font-medium">
                                  {option.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        label="Price"
                        helper={
                          isPaid
                            ? "Entry fee for the main event."
                            : "Free events use Rs 0."
                        }
                      />
                      <input
                        id={`${uid}-price`}
                        type="number"
                        min={1}
                        {...register("price")}
                        disabled={!isPaid}
                        placeholder={isPaid ? "1500" : "0"}
                        className={`${inputClassName} border-b border-slate-200 disabled:cursor-not-allowed disabled:text-slate-400`}
                      />
                      <FieldError
                        message={errors.price?.message as string | undefined}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <FieldLabel
                      label="Thumbnail"
                      helper="Used on cards and list views."
                    />
                    <label
                      htmlFor={`${uid}-thumbnail`}
                      className="flex cursor-pointer flex-col items-center justify-center rounded-xl bg-slate-100 px-4 py-6 text-center"
                    >
                      <ImagePlus size={22} className="text-slate-400" />
                      <p className="mt-3 text-sm font-medium text-slate-600">
                        Upload thumbnail image
                      </p>
                    </label>
                    <input
                      id={`${uid}-thumbnail`}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        updatePreview(
                          event.target.files?.[0] ?? null,
                          thumbnailPreview,
                          setThumbnailFile,
                          setThumbnailPreview,
                          initialData?.thumbnail ?? "",
                          thumbnailPreviewRef,
                        )
                      }
                    />
                    {thumbnailPreview ? (
                      <Image
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        width={420}
                        height={160}
                        className="mt-3 h-28 w-full rounded-xl object-cover"
                      />
                    ) : null}
                  </div>

                  <div>
                    <FieldLabel
                      label="Cover image"
                      helper="Main hero image used on the event details page."
                    />
                    <label
                      htmlFor={`${uid}-coverImage`}
                      className="flex cursor-pointer flex-col items-center justify-center rounded-xl bg-slate-100 px-4 py-6 text-center"
                    >
                      <ImagePlus size={22} className="text-slate-400" />
                      <p className="mt-3 text-sm font-medium text-slate-600">
                        Upload cover image
                      </p>
                    </label>
                    <input
                      id={`${uid}-coverImage`}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        updatePreview(
                          event.target.files?.[0] ?? null,
                          coverImagePreview,
                          setCoverImageFile,
                          setCoverImagePreview,
                          initialData?.coverImage ?? "",
                          coverImagePreviewRef,
                        )
                      }
                    />
                    {coverImagePreview ? (
                      <Image
                        src={coverImagePreview}
                        alt="Cover image preview"
                        width={420}
                        height={160}
                        className="mt-3 h-28 w-full rounded-xl object-cover"
                      />
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <div className="mb-5">
                    <h3 className="text-lg font-semibold text-slate-950">
                      Registration settings
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Control when registration opens and whether seats are
                      limited.
                    </p>
                  </div>

                  <div className="space-y-5">
                    <Controller
                      control={control}
                      name="hasCustomRegistrationWindow"
                      render={({ field }) => (
                        <label className="flex items-start gap-3 py-2">
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={(event) => {
                              field.onChange(event.target.checked);
                              if (!event.target.checked) {
                                setValue("registrationStartsAt", "");
                                setValue("registrationEndsAt", "");
                              }
                            }}
                            className="mt-1 h-4 w-4 accent-[#14B8A6]"
                          />
                          <span>
                            <span className="block text-sm font-semibold text-slate-800">
                              Different registration time
                            </span>
                            <span className="mt-1 block text-xs leading-5 text-slate-500">
                              Enable a custom registration window using
                              `registrationStartsAt` and `registrationEndsAt`.
                            </span>
                          </span>
                        </label>
                      )}
                    />

                    {hasCustomRegistrationWindow ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <FieldLabel label="Registration starts at" />
                          <input
                            type="datetime-local"
                            {...register("registrationStartsAt")}
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                          <FieldError
                            message={errors.registrationStartsAt?.message}
                          />
                        </div>

                        <div>
                          <FieldLabel label="Registration ends at" />
                          <input
                            type="datetime-local"
                            {...register("registrationEndsAt")}
                            className={`${inputClassName} border-b border-slate-200`}
                          />
                          <FieldError
                            message={errors.registrationEndsAt?.message}
                          />
                        </div>
                      </div>
                    ) : null}

                    <Controller
                      control={control}
                      name="hasLimitedEntry"
                      render={({ field }) => (
                        <label className="flex items-start gap-3 py-2">
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={(event) => {
                              field.onChange(event.target.checked);
                              if (!event.target.checked) {
                                setValue("maxAttendees", "");
                              }
                            }}
                            className="mt-1 h-4 w-4 accent-[#14B8A6]"
                          />
                          <span>
                            <span className="block text-sm font-semibold text-slate-800">
                              Limited entry
                            </span>
                            <span className="mt-1 block text-xs leading-5 text-slate-500">
                              Enable `maxAttendees` to cap registrations.
                            </span>
                          </span>
                        </label>
                      )}
                    />

                    {hasLimitedEntry ? (
                      <div>
                        <FieldLabel label="Maximum attendees" />
                        <Controller
                          control={control}
                          name="maxAttendees"
                          render={({ field }) => (
                            <input
                              type="number"
                              min={1}
                              value={field.value}
                              onChange={(event) =>
                                field.onChange(
                                  event.target.value === ""
                                    ? ""
                                    : Number(event.target.value),
                                )
                              }
                              placeholder="250"
                              className={`${inputClassName} border-b border-slate-200`}
                            />
                          )}
                        />
                        <FieldError message={errors.maxAttendees?.message} />
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <div className="mb-5">
                    <h3 className="text-lg font-semibold text-slate-950">
                      Meta information
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Keep discovery and publishing information in one clean
                      place.
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <FieldLabel
                        label="Tags"
                        helper="Separate tags with commas."
                      />
                      <input
                        {...register("tags")}
                        placeholder="technology, startup, networking"
                        className={`${inputClassName} border-b border-slate-200`}
                      />
                    </div>

                    <div>
                      <FieldLabel label="SEO title" />
                      <input
                        {...register("seoTitle")}
                        placeholder="Annual Tech Summit 2026"
                        className={`${inputClassName} border-b border-slate-200`}
                      />
                    </div>

                    <div>
                      <FieldLabel label="SEO description" />
                      <textarea
                        {...register("seoDescription")}
                        rows={4}
                        placeholder="Short search-friendly description for listings and previews."
                        className={`${inputClassName} resize-none border-b border-slate-200`}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        label="Status"
                        helper="Maps to the `event_status_enum` in the API."
                      />
                      <Controller
                        control={control}
                        name="status"
                        render={({ field }) => (
                          <div className="flex flex-wrap gap-2">
                            {EVENT_STATUSES.map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => field.onChange(status)}
                                className={`rounded-xl px-3 py-2 text-sm font-medium capitalize transition ${
                                  selectedStatus === status
                                    ? "bg-slate-900 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
