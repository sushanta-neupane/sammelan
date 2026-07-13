"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { registerEventAction } from "@/action/event.action";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getRegistrationWindowState } from "@/lib/registration-window";
import type { Questions, SubEventType } from "@/lib/types/event.types";

type EventRegistrationFormProps = {
  eventTitle: string;
  eventId: string;
  eventPrice: number;
  questions: Questions[];
  subEvents: SubEventType[];
  isOnline?: boolean;
  registrationStartsAt?: string | null;
  registrationEndsAt?: string | null;
};

type FormValues = Record<string, string | string[]>;

type RegistrationAnswer = {
  questionId: string;
  answerText?: string | null;
  answerJson?: number | boolean | string[] | null;
};

export default function EventRegistrationForm({
  eventTitle,
  eventId,
  eventPrice,
  questions,
  subEvents,
  isOnline = false,
  registrationStartsAt,
  registrationEndsAt,
}: EventRegistrationFormProps) {
  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.sortOrder - b.sortOrder),
    [questions],
  );

  const initialValues = useMemo<FormValues>(() => {
    return sortedQuestions.reduce<FormValues>((acc, question) => {
      acc[question.id] =
        question.type === "checkbox" || question.type === "multiple-checkbox"
          ? []
          : "";
      return acc;
    }, {});
  }, [sortedQuestions]);

  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedSubEventIds, setSelectedSubEventIds] = useState<string[]>([]);
  const [selectedPaymentOption, setSelectedPaymentOption] = useState<
    "esewa" | "pay_at_event" | null
  >(null);
  const router = useRouter();

  useEffect(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  useEffect(() => {
    const includedSubEventIds = subEvents
      .filter((subEvent) => (subEvent.price ?? 0) === 0)
      .map((subEvent) => subEvent.id)
      .filter((id): id is string => Boolean(id));

    setSelectedSubEventIds(includedSubEventIds);
  }, [subEvents]);

  const validationSchema = useMemo(() => {
    const shape = sortedQuestions.reduce<Record<string, z.ZodTypeAny>>(
      (acc, question) => {
        const requiredMessage = `${question.question} is required`;

        if (
          question.type === "checkbox" ||
          question.type === "multiple-checkbox"
        ) {
          acc[question.id] = question.isRequired
            ? z.array(z.string()).min(1, requiredMessage)
            : z.array(z.string());
          return acc;
        }

        const stringSchema = question.isRequired
          ? z.string().trim().min(1, requiredMessage)
          : z.string();
        let fieldSchema: z.ZodTypeAny = stringSchema;

        if (question.type === "email") {
          fieldSchema = fieldSchema.refine(
            (value) =>
              value.trim().length === 0 ||
              z.string().email().safeParse(value.trim()).success,
            "Please enter a valid email address",
          );
        }

        acc[question.id] = fieldSchema;
        return acc;
      },
      {},
    );

    return z.object(shape);
  }, [sortedQuestions]);

  const handleInputChange = (questionId: string, value: string) => {
    setValues((prev) => ({
      ...prev,
      [questionId]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [questionId]: "",
    }));
  };

  const handleCheckboxChange = (
    questionId: string,
    option: string,
    checked: boolean,
  ) => {
    setValues((prev) => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];

      return {
        ...prev,
        [questionId]: checked
          ? [...current, option]
          : current.filter((item) => item !== option),
      };
    });

    setErrors((prev) => ({
      ...prev,
      [questionId]: "",
    }));
  };

  const validateForm = () => {
    const result = validationSchema.safeParse(values);

    if (result.success) {
      setErrors({});
      return true;
    }

    const nextErrors: Record<string, string> = {};

    for (const issue of result.error.issues) {
      const fieldName = issue.path[0];
      if (typeof fieldName === "string" && !nextErrors[fieldName]) {
        nextErrors[fieldName] = issue.message;
      }
    }

    setErrors(nextErrors);
    return false;
  };

  const isJsonAnswerType = (type: string) => {
    return type === "checkbox" || type === "multiple-checkbox";
  };

  const buildAnswerPayload = (question: Questions): RegistrationAnswer => {
    const value = values[question.id];

    if (isJsonAnswerType(question.type)) {
      return {
        questionId: question.id,
        answerText: null,
        answerJson: Array.isArray(value) ? value : [],
      };
    }

    return {
      questionId: question.id,
      answerText: Array.isArray(value)
        ? JSON.stringify(value)
        : String(value ?? ""),
      answerJson: null,
    };
  };

  const includedSubEvents = useMemo(
    () => subEvents.filter((subEvent) => (subEvent.price ?? 0) === 0),
    [subEvents],
  );

  const paidSubEvents = useMemo(
    () => subEvents.filter((subEvent) => (subEvent.price ?? 0) > 0),
    [subEvents],
  );

  const additionalPrice = useMemo(
    () =>
      paidSubEvents.reduce((sum, subEvent) => {
        if (!subEvent.id || !selectedSubEventIds.includes(subEvent.id)) {
          return sum;
        }

        return sum + (subEvent.price ?? 0);
      }, 0),
    [paidSubEvents, selectedSubEventIds],
  );

  const totalPayable = eventPrice + additionalPrice;
  const requiresPayment = totalPayable > 0;

  const toggleSubEvent = (subEvent: SubEventType) => {
    if (!subEvent.id) return;
    if ((subEvent.price ?? 0) === 0) return;

    setSelectedSubEventIds((current) =>
      current.includes(subEvent.id as string)
        ? current.filter((id) => id !== subEvent.id)
        : [...current, subEvent.id as string],
    );
  };

  const submitEsewaForm = (paymentForm: {
    action: string;
    fields: Record<string, string>;
  }) => {
    console.log("[eSewa submit] preparing browser form", {
      action: paymentForm.action,
      fieldNames: Object.keys(paymentForm.fields),
      fields: paymentForm.fields,
    });

    const form = document.createElement("form");
    form.method = "POST";
    form.action = paymentForm.action;

    for (const [name, value] of Object.entries(paymentForm.fields)) {
      console.log("[eSewa submit] adding hidden input", { name, value });

      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    }

    document.body.appendChild(form);
    console.log("[eSewa submit] form appended, submitting now", {
      method: form.method,
      action: form.action,
      inputCount: form.elements.length,
    });

    form.submit();
  };

  const handlePaymentClick =
    (paymentOption: "esewa" | "pay_at_event") =>
    (event: React.MouseEvent<HTMLButtonElement>) => {
      void handleSubmit(
        event as unknown as React.FormEvent<HTMLFormElement>,
        paymentOption,
      );
    };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
    paymentOption?: "esewa" | "pay_at_event",
  ) => {
    e.preventDefault();
    setSelectedPaymentOption(paymentOption ?? null);

    console.log("[registration form] submit started", {
      eventTitle,
      eventId,
      paymentOption: paymentOption ?? null,
      requiresPayment,
      totalPayable,
      selectedSubEventIds,
    });

    const registrationWindow = getRegistrationWindowState({
      registrationStartsAt,
      registrationEndsAt,
    });

    if (!registrationWindow.isOpen) {
      toast.error(registrationWindow.message);
      return;
    }

    if (!validateForm()) {
      console.log("[registration form] client validation failed");
      return;
    }

    if (requiresPayment && !paymentOption) {
      console.log("[registration form] payment option missing for paid event", {
        totalPayable,
      });

      toast.error("Choose a payment option to continue.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        answers: sortedQuestions.map(buildAnswerPayload),
        selectedSubEventIds: selectedSubEventIds.filter(
          (id) => !includedSubEvents.some((subEvent) => subEvent.id === id),
        ),
        paymentOption: paymentOption,
      };

      console.log(
        "[registration form] sending registerEventAction payload",
        payload,
      );

      const response = await registerEventAction(eventId, payload);
      console.log("[registration form] registerEventAction response", response);

      if (response.success) {
        const nextAction = response.data?.nextAction;
        console.log("[registration form] successful response nextAction", {
          nextAction,
          hasPaymentForm: Boolean(response.data?.paymentForm),
        });

        if (nextAction === "redirect_esewa" && response.data?.paymentForm) {
          submitEsewaForm(response.data.paymentForm);
          return;
        }

        if (nextAction === "pending_payment") {
          toast.success(
            "Registration saved. Payment will be collected at the event.",
          );
          router.push(`/events/${eventId}/`);
          return;
        }

        toast.success("Registration successful!");
        router.push(`/events/${eventId}/`);
      } else {
        console.log("[registration form] API returned failure", response);

        const apiErrors: Record<string, string> = {};
        const missingQuestionIds =
          response.data &&
          typeof response.data === "object" &&
          "missingQuestionIds" in response.data &&
          Array.isArray(response.data.missingQuestionIds)
            ? response.data.missingQuestionIds
            : [];

        for (const questionId of missingQuestionIds) {
          if (typeof questionId !== "string") continue;
          const question = sortedQuestions.find(
            (item) => item.id === questionId,
          );
          apiErrors[questionId] = question?.question
            ? `${question.question} is required`
            : "This field is required";
        }

        if (Object.keys(apiErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...apiErrors }));
        }

        toast.error(
          response.message || "Registration failed. Please try again.",
        );
      }
    } catch (error) {
      console.error("[registration form] unexpected submit error", error);
      toast.error("Something went wrong while submitting the form");
    } finally {
      console.log("[registration form] submit finished", {
        eventId,
        paymentOption: paymentOption ?? null,
      });

      setSubmitting(false);
    }
  };

  const EsewaIcon = () => (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="h-4 w-4">
      <rect width="64" height="64" rx="14" fill="#60BB46" />
      <path
        d="M20 21h24l-2.8 6.3H27.4l-1.5 3.4h13.8l-2.8 6.3H23.1L20 45h-8l10.8-24Z"
        fill="#fff"
      />
    </svg>
  );

  const renderQuestionField = (question: Questions) => {
    const commonInputClass =
      "w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

    switch (question.type) {
      case "textarea":
        return (
          <textarea
            id={question.id}
            name={question.id}
            rows={4}
            value={
              typeof values[question.id] === "string" ? values[question.id] : ""
            }
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            className={commonInputClass}
            placeholder={question.description || "Enter your answer"}
          />
        );

      case "email":
        return (
          <input
            id={question.id}
            name={question.id}
            type="email"
            value={
              typeof values[question.id] === "string" ? values[question.id] : ""
            }
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            className={commonInputClass}
            placeholder={question.description || "Enter your email"}
          />
        );

      case "number":
        return (
          <input
            id={question.id}
            name={question.id}
            type="number"
            value={
              typeof values[question.id] === "string" ? values[question.id] : ""
            }
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            className={commonInputClass}
            placeholder={question.description || "Enter a number"}
          />
        );

      case "date":
        return (
          <input
            id={question.id}
            name={question.id}
            type="date"
            value={
              typeof values[question.id] === "string" ? values[question.id] : ""
            }
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            className={commonInputClass}
          />
        );

      case "select":
      case "multiple-choice":
        return (
          <Select
            value={
              typeof values[question.id] === "string"
                ? (values[question.id] as string)
                : ""
            }
            onValueChange={(val) => handleInputChange(question.id, val)}
          >
            <SelectTrigger id={question.id}>
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {question.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "radio":
        return (
          <div className="space-y-2">
            {question.options?.map((option) => (
              <label
                key={option}
                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name={question.id}
                  value={option}
                  checked={values[question.id] === option}
                  onChange={(e) =>
                    handleInputChange(question.id, e.target.value)
                  }
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case "checkbox":
      case "multiple-checkbox":
        return (
          <div className="space-y-2">
            {question.options?.map((option) => {
              const selectedValues = Array.isArray(values[question.id])
                ? values[question.id]
                : [];

              return (
                <label
                  key={option}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    value={option}
                    checked={selectedValues.includes(option)}
                    onChange={(e) =>
                      handleCheckboxChange(
                        question.id,
                        option,
                        e.target.checked,
                      )
                    }
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        );

      default:
        return (
          <input
            id={question.id}
            name={question.id}
            type="text"
            value={
              typeof values[question.id] === "string" ? values[question.id] : ""
            }
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            className={commonInputClass}
            placeholder={question.description || "Enter your answer"}
          />
        );
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {subEvents.length > 0 || eventPrice > 0 ? (
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50/80 px-4 py-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              Pricing & access
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Review the event fee and choose any paid add-ons before you
              continue.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-gray-700">Main event</span>
              <span className="font-semibold text-gray-900">
                {eventPrice > 0 ? `Rs ${eventPrice}` : "Free"}
              </span>
            </div>
          </div>

          {includedSubEvents.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
                Included
              </p>
              <div className="flex flex-wrap gap-2">
                {includedSubEvents.map((subEvent) => {
                  return (
                    <div
                      key={subEvent.id ?? subEvent.title}
                      className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 px-3 py-2 text-sm text-gray-500"
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border border-gray-400 bg-gray-300 text-[10px] text-white">
                        ✓
                      </span>
                      <span>{subEvent.title}</span>
                      <span className="text-xs font-medium text-gray-400">
                        Included
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {paidSubEvents.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
                Extra price
              </p>
              <div className="flex flex-wrap gap-2">
                {paidSubEvents.map((subEvent) => {
                  const isSelected =
                    !!subEvent.id &&
                    selectedSubEventIds.includes(subEvent.id as string);

                  return (
                    <button
                      key={subEvent.id ?? subEvent.title}
                      type="button"
                      onClick={() => toggleSubEvent(subEvent)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition ${
                        isSelected
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-gray-200 bg-white text-gray-700"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border text-[11px] leading-none ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-gray-300 text-gray-500"
                        }`}
                      >
                        {isSelected ? "✓" : "+"}
                      </span>
                      <span>{subEvent.title}</span>
                      <span className="text-xs font-semibold">
                        +Rs {subEvent.price ?? 0}
                      </span>
                      {isSelected ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Added
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-gray-400">
                          Optional
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {additionalPrice > 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Extra +Rs {additionalPrice} will be added from your selected paid
              sub-events.
            </div>
          ) : paidSubEvents.length > 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
              Paid sub-events are optional. Select the ones you want before
              paying.
            </div>
          ) : null}

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-emerald-900">
                Total payable
              </span>
              <span className="text-lg font-bold text-emerald-900">
                {requiresPayment ? `Rs ${totalPayable}` : "Free"}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {sortedQuestions.length > 0 ? (
        sortedQuestions.map((question) => (
          <div key={question.id} className="space-y-2">
            <label
              htmlFor={question.id}
              className="block text-sm font-semibold text-gray-900"
            >
              {question.question}
              {question.isRequired && (
                <span className="ml-1 text-red-500">*</span>
              )}
            </label>

            {question.description && (
              <p className="text-xs text-gray-500">{question.description}</p>
            )}

            {renderQuestionField(question)}

            {errors[question.id] && (
              <p className="text-xs text-red-500">{errors[question.id]}</p>
            )}
          </div>
        ))
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No registration questions available for this event.
        </div>
      )}

      {requiresPayment ? (
        <div className="space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handlePaymentClick("esewa")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#60BB46] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && selectedPaymentOption === "esewa" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Redirecting to eSewa...
              </>
            ) : (
              <>
                <EsewaIcon />
                Pay now with eSewa
              </>
            )}
          </button>

          {isOnline ? (
            <p className="text-xs text-gray-500">
              Online events accept eSewa only. Your joining link will be emailed
              once payment is confirmed.
            </p>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePaymentClick("pay_at_event")}
              className="inline-flex w-full items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && selectedPaymentOption === "pay_at_event" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving pending payment...
                </>
              ) : (
                "Pay at event"
              )}
            </button>
          )}
        </div>
      ) : (
        <button
          type="submit"
          disabled={submitting}
          onClick={() => setSelectedPaymentOption(null)}
          className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            "Submit registration"
          )}
        </button>
      )}
    </form>
  );
}
