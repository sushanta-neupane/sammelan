"use client";

import { format } from "date-fns";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  buildDatetimeLocal,
  parseDatetimeLocal,
  startOfToday,
} from "@/lib/validation/date-time";

type EventDateTimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minDateValue?: string;
};

const toDateOnly = (value: string) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatDateLabel = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Pick a date";
  return format(date, "PPP");
};

export default function EventDateTimeField({
  label,
  value,
  onChange,
  error,
  minDateValue,
}: EventDateTimeFieldProps) {
  const { date, time } = parseDatetimeLocal(value);
  const selectedDate = toDateOnly(value);
  const minDate = (() => {
    const today = startOfToday();
    const dependent = toDateOnly(minDateValue ?? "");

    if (!dependent) {
      return today;
    }

    return dependent > today ? dependent : today;
  })();

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_132px]">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              data-empty={!date}
              className={cn(
                "w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground",
                error && "border-destructive",
              )}
            >
              {date ? formatDateLabel(value) : <span>Pick a date</span>}
              <ChevronDownIcon className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate ?? undefined}
              onSelect={(selected) => {
                if (!selected) return;

                const nextDate = format(selected, "yyyy-MM-dd");
                onChange(buildDatetimeLocal(nextDate, time));
              }}
              defaultMonth={selectedDate ?? minDate}
              disabled={(selected) => selected < minDate}
            />
          </PopoverContent>
        </Popover>

        <Input
          type="time"
          value={time}
          onChange={(event) =>
            onChange(buildDatetimeLocal(date, event.target.value))
          }
          className={error ? "border-destructive" : undefined}
        />
      </div>
      {error ? (
        <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
