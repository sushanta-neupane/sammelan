"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createSubEvent, updateSubEvent } from "@/action/event.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SubEventScanMode, SubEventType } from "@/lib/types/event.types";

type SubEventsManagerProps = {
  eventId: string;
  initialSubEvents: SubEventType[];
};

type DraftState = {
  title: string;
  subtitle: string;
  scanMode: SubEventScanMode;
  isIncluded: boolean;
  price: string;
};

const EMPTY_DRAFT: DraftState = {
  title: "",
  subtitle: "",
  scanMode: "single_use",
  isIncluded: true,
  price: "",
};

export default function SubEventsManager({
  eventId,
  initialSubEvents,
}: SubEventsManagerProps) {
  const [subEvents, setSubEvents] = useState(initialSubEvents);
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!draft.title.trim()) {
      toast.error("Title is required");
      return;
    }

    if (!draft.isIncluded && Number(draft.price || 0) <= 0) {
      toast.error("Price is required for separately priced sub-events");
      return;
    }

    setSubmitting(true);

    try {
      const response = await createSubEvent(eventId, {
        title: draft.title.trim(),
        description: draft.subtitle.trim() || undefined,
        scanMode: draft.scanMode,
        type: "addon",
        price: draft.isIncluded ? 0 : Number(draft.price || 0),
        maxPerRegistration: 1,
        isRequired: false,
        isActive: true,
      });

      if (!response.success || !response.data) {
        toast.error(response.message ?? "Failed to create sub-event");
        return;
      }

      setSubEvents((current) => [response.data as SubEventType, ...current]);
      setDraft(EMPTY_DRAFT);
      toast.success("Sub-event created");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create sub-event",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (subEvent: SubEventType) => {
    if (!subEvent.id) return;

    if (!subEvent.title.trim()) {
      toast.error("Title is required");
      return;
    }

    setSavingId(subEvent.id);

    try {
      const response = await updateSubEvent(subEvent.id, {
        title: subEvent.title.trim(),
        description: subEvent.description?.trim() || "",
        scanMode: subEvent.scanMode,
        price: subEvent.price ?? 0,
      });

      if (!response.success || !response.data) {
        toast.error(response.message ?? "Failed to update sub-event");
        return;
      }

      const updatedSubEvent = response.data;
      setSubEvents((current) =>
        current.map((item) =>
          item.id === subEvent.id ? updatedSubEvent : item,
        ),
      );
      toast.success("Sub-event updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update sub-event",
      );
    } finally {
      setSavingId(null);
    }
  };

  const updateLocalSubEvent = (
    id: string | undefined,
    patch: Partial<SubEventType>,
  ) => {
    if (!id) return;

    setSubEvents((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  return (
    <div className="space-y-8">
      {/* Add sub-event form */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h2 className="font-display text-base font-semibold text-foreground">
              Add sub-event
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Mark each sub-event as included in the main event or as a separate
              extra with its own price.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="VIP entry"
                className="text-base"
              />
            </div>

            <div className="space-y-2">
              <Label>QR mode</Label>
              <div className="flex gap-2">
                {(
                  [
                    { value: "single_use", label: "Single use" },
                    { value: "multi_use", label: "Multiple use" },
                  ] as const
                ).map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={
                      draft.scanMode === option.value ? "default" : "outline"
                    }
                    className={
                      draft.scanMode === option.value ? "" : "bg-background"
                    }
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        scanMode: option.value,
                      }))
                    }
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Subtitle</Label>
            <Textarea
              value={draft.subtitle}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subtitle: event.target.value,
                }))
              }
              placeholder="Shown as a short supporting line under the sub-event title."
              className="min-h-24 resize-none text-base"
            />
          </div>

          <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Included in main event
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Included sub-events appear as free add-ons in registration.
                </p>
              </div>
              <Switch
                checked={draft.isIncluded}
                onCheckedChange={(checked) =>
                  setDraft((current) => ({
                    ...current,
                    isIncluded: checked,
                    price: checked ? "" : current.price,
                  }))
                }
              />
            </div>

            {!draft.isIncluded ? (
              <div className="max-w-xs">
                <Label>Price</Label>
                <Input
                  type="number"
                  min={0}
                  value={draft.price}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                  placeholder="250"
                  className="mt-2 text-base"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  This will be shown as an extra paid sub-event during
                  registration.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Included sub-events will appear as selectable included options
                during registration.
              </p>
            )}
          </div>

          <Button type="button" onClick={handleCreate} disabled={submitting}>
            {submitting ? "Saving..." : "Add sub-event"}
          </Button>
        </CardContent>
      </Card>

      {/* Existing sub-events */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Manage sub-events
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit the title, subtitle, QR mode, and whether the sub-event is
            included or separately priced.
          </p>
        </div>

        {subEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sub-events yet.</p>
        ) : (
          <div className="space-y-4">
            {subEvents.map((subEvent) => (
              <Card key={subEvent.id}>
                <CardContent className="space-y-4 p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input
                        value={subEvent.title}
                        onChange={(event) =>
                          updateLocalSubEvent(subEvent.id, {
                            title: event.target.value,
                          })
                        }
                        className="text-base"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>QR mode</Label>
                      <div className="flex gap-2">
                        {(
                          [
                            { value: "single_use", label: "Single use" },
                            { value: "multi_use", label: "Multiple use" },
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
                            className={
                              subEvent.scanMode === option.value
                                ? ""
                                : "bg-background"
                            }
                            onClick={() =>
                              updateLocalSubEvent(subEvent.id, {
                                scanMode: option.value as SubEventScanMode,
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
                    <Label>Subtitle</Label>
                    <Textarea
                      value={subEvent.description ?? ""}
                      onChange={(event) =>
                        updateLocalSubEvent(subEvent.id, {
                          description: event.target.value,
                        })
                      }
                      className="min-h-24 resize-none text-base"
                    />
                  </div>

                  <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Included in main event
                        </p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          Turn off to charge separately for this add-on.
                        </p>
                      </div>
                      <Switch
                        checked={(subEvent.price ?? 0) === 0}
                        onCheckedChange={(checked) =>
                          updateLocalSubEvent(subEvent.id, {
                            price: checked ? 0 : subEvent.price || 1,
                          })
                        }
                      />
                    </div>

                    {(subEvent.price ?? 0) > 0 ? (
                      <div className="max-w-xs">
                        <Label>Price</Label>
                        <Input
                          type="number"
                          min={0}
                          value={subEvent.price ?? 0}
                          onChange={(event) =>
                            updateLocalSubEvent(subEvent.id, {
                              price: Number(event.target.value) || 0,
                            })
                          }
                          className="mt-2 text-base"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        This sub-event is shown as included during registration.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleUpdate(subEvent)}
                      disabled={savingId === subEvent.id}
                    >
                      {savingId === subEvent.id ? "Saving..." : "Update"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
