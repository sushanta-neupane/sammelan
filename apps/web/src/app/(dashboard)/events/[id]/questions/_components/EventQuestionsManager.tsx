"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
} from "@/action/event.action";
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
import { Textarea } from "@/components/ui/textarea";
import type { CreateQuestionRequest, Questions } from "@/lib/types/event.types";

const QUESTION_TYPES: Array<CreateQuestionRequest["type"]> = [
  "text",
  "textarea",
  "radio",
  "checkbox",
  "select",
];

function isOptionsType(type: CreateQuestionRequest["type"]) {
  return type === "radio" || type === "checkbox" || type === "select";
}

function parseOptions(raw: string) {
  return raw
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
}

function optionsToText(options?: string[]) {
  return (options ?? []).join("\n");
}

export default function EventQuestionsManager({
  eventId,
  eventTitle,
  initialQuestions,
}: {
  eventId: string;
  eventTitle: string;
  initialQuestions: Questions[];
}) {
  const [questions, setQuestions] = useState<Questions[]>(initialQuestions);
  const [pending, startTransition] = useTransition();

  const nextSortOrder = useMemo(() => {
    const maxSort = Math.max(0, ...questions.map((q) => q.sortOrder ?? 0));
    return maxSort + 1;
  }, [questions]);

  const [draft, setDraft] = useState<{
    question: string;
    description: string;
    type: CreateQuestionRequest["type"];
    optionsText: string;
    isRequired: boolean;
  }>({
    question: "",
    description: "",
    type: "text",
    optionsText: "",
    isRequired: false,
  });

  const handleCreate = () => {
    if (!draft.question.trim()) {
      toast.error("Question text is required");
      return;
    }

    if (
      isOptionsType(draft.type) &&
      parseOptions(draft.optionsText).length < 2
    ) {
      toast.error("Add at least 2 options");
      return;
    }

    startTransition(async () => {
      const payload: CreateQuestionRequest = {
        question: draft.question.trim(),
        description: draft.description.trim(),
        type: draft.type,
        options: isOptionsType(draft.type)
          ? parseOptions(draft.optionsText)
          : undefined,
        isRequired: draft.isRequired,
        sortOrder: nextSortOrder,
      };

      const response = await createQuestion(eventId, payload);
      if (!response.success || !response.data) {
        toast.error(response.message || "Failed to create question");
        return;
      }

      setQuestions((prev) => [...prev, response.data as Questions]);
      setDraft({
        question: "",
        description: "",
        type: "text",
        optionsText: "",
        isRequired: false,
      });
      toast.success("Question added");
    });
  };

  const handleUpdate = (id: string, patch: Partial<Questions>) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    );
  };

  const handleSave = (question: Questions) => {
    if (!question.question.trim()) {
      toast.error("Question text is required");
      return;
    }

    const type = question.type as CreateQuestionRequest["type"];
    if (isOptionsType(type) && (question.options?.length ?? 0) < 2) {
      toast.error("Add at least 2 options");
      return;
    }

    startTransition(async () => {
      const response = await updateQuestion(eventId, question.id, {
        question: question.question.trim(),
        description: question.description?.trim() || "",
        type,
        options: isOptionsType(type) ? (question.options ?? []) : undefined,
        isRequired: Boolean(question.isRequired),
        sortOrder: question.sortOrder,
      });

      if (!response.success || !response.data) {
        toast.error(response.message || "Failed to save question");
        return;
      }

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === question.id ? (response.data as Questions) : q,
        ),
      );
      toast.success("Saved");
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const response = await deleteQuestion(eventId, id);
      if (!response.success) {
        toast.error(response.message || "Failed to delete question");
        return;
      }
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      toast.success("Deleted");
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Form questions
        </h1>
        <p className="mt-1 text-muted-foreground">
          Build the registration form for{" "}
          <span className="font-semibold text-foreground">{eventTitle}</span>.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h3 className="mb-0.5 text-base font-display font-semibold">
              Add question
            </h3>
            <p className="text-xs text-muted-foreground">
              These questions appear during attendee registration.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Question</Label>
            <Input
              value={draft.question}
              onChange={(e) =>
                setDraft((p) => ({ ...p, question: e.target.value }))
              }
              placeholder="e.g., Dietary preference"
              className="text-base"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={draft.type}
                onValueChange={(val) =>
                  setDraft((p) => {
                    const nextType = val as CreateQuestionRequest["type"];
                    return {
                      ...p,
                      type: nextType,
                      optionsText: isOptionsType(nextType) ? p.optionsText : "",
                    };
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUESTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={draft.description}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Optional helper text"
              />
            </div>
          </div>

          {isOptionsType(draft.type) ? (
            <div className="space-y-2">
              <Label>Options</Label>
              <Textarea
                value={draft.optionsText}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, optionsText: e.target.value }))
                }
                placeholder={"One option per line\nVegetarian\nVegan\nNon-veg"}
                className="min-h-28 resize-none"
              />
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={draft.isRequired}
              onChange={(e) =>
                setDraft((p) => ({ ...p, isRequired: e.target.checked }))
              }
              className="h-4 w-4 accent-primary"
            />
            Required
          </label>

          <Button
            onClick={handleCreate}
            disabled={pending}
            className="rounded-full"
          >
            <Plus className="h-4 w-4" />
            Add question
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="mb-0.5 text-base font-display font-semibold">
                Questions
              </h3>
              <p className="text-xs text-muted-foreground">
                {questions.length} total
              </p>
            </div>
            <Badge variant="secondary" className="rounded-full">
              Registration
            </Badge>
          </div>

          {questions.length === 0 ? (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-10 text-center">
              <p className="font-semibold text-foreground">No questions yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add your first question above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {questions
                .slice()
                .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                .map((q) => {
                  const type = q.type as CreateQuestionRequest["type"];
                  return (
                    <div key={q.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {q.question}
                            </p>
                            <Badge variant="outline" className="rounded-full">
                              {q.type}
                            </Badge>
                            {q.isRequired ? (
                              <Badge
                                className="rounded-full"
                                variant="secondary"
                              >
                                Required
                              </Badge>
                            ) : null}
                          </div>
                          {q.description ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {q.description}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSave(q)}
                            disabled={pending}
                          >
                            <Save className="h-4 w-4" />
                            Save
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(q.id)}
                            disabled={pending}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Question</Label>
                          <Input
                            value={q.question}
                            onChange={(e) =>
                              handleUpdate(q.id, { question: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Type</Label>
                          <Select
                            value={type}
                            onValueChange={(val) => {
                              const nextType =
                                val as CreateQuestionRequest["type"];
                              handleUpdate(q.id, {
                                type: nextType,
                                options: isOptionsType(nextType)
                                  ? (q.options ?? ["Option 1", "Option 2"])
                                  : undefined,
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {QUESTION_TYPES.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {t}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2 sm:col-span-2">
                          <Label>Description</Label>
                          <Input
                            value={q.description ?? ""}
                            onChange={(e) =>
                              handleUpdate(q.id, {
                                description: e.target.value,
                              })
                            }
                          />
                        </div>

                        {isOptionsType(type) ? (
                          <div className="space-y-2 sm:col-span-2">
                            <Label>Options</Label>
                            <Textarea
                              value={optionsToText(q.options)}
                              onChange={(e) =>
                                handleUpdate(q.id, {
                                  options: parseOptions(e.target.value),
                                })
                              }
                              className="min-h-24 resize-none"
                            />
                          </div>
                        ) : null}

                        <label className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={Boolean(q.isRequired)}
                            onChange={(e) =>
                              handleUpdate(q.id, {
                                isRequired: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          Required
                        </label>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
