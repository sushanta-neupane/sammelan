import { format } from 'date-fns';
import { CalendarIcon, X } from 'lucide-react';
import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export function DateRangePicker({
  className,
  open,
  setOpenChange,
  selectedDate,
  onDateChange,
}: React.HTMLAttributes<HTMLDivElement> & {
  open?: boolean;
  setOpenChange?: (v: boolean) => void;
  selectedDate?: DateRange | undefined;
  onDateChange?: (dateRange: DateRange | undefined) => void;
}) {
  const [date, setDate] = React.useState<DateRange | undefined>(selectedDate);

  React.useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const handleDateChange = (newDate: DateRange | undefined) => {
    setDate(newDate);

    if (!newDate) {
      onDateChange?.(newDate);
      setOpenChange?.(false);
    } else if (
      newDate.from &&
      newDate.to &&
      newDate.from.getTime() !== newDate.to.getTime()
    ) {
      onDateChange?.(newDate);
      setOpenChange?.(false);
    }
  };

  const handleClear = () => {
    setDate(undefined);
    onDateChange?.(undefined);
    setOpenChange?.(false);
  };

  return (
    <div className={cn('grid gap-2 relative', className)}>
      <Popover open={open} onOpenChange={setOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant={'date'}
            className={cn(
              'w-full justify-center text-left text-base font-normal h-[44px] bg-[#FBFCFE] px-4',
              !date && 'text-black',
            )}
          >
            <div className="flex items-center justify-between w-full">
              <div>
                {date?.from && date?.to ? (
                  <>
                    {format(date.from, 'LLL dd, y')} -{' '}
                    {format(date.to, 'LLL dd, y')}
                  </>
                ) : date?.from ? (
                  <>{format(date.from, 'LLL dd, y')} - Select end date</>
                ) : (
                  <span className="text-[#C0C0C0] font-normal text-base">
                    Start date - End date
                  </span>
                )}
              </div>
              <div>
                {date ? (
                  <div className="min-h-5 min-w-5" />
                ) : (
                  <CalendarIcon className="mr-2 size-6" stroke="#C0C0C0" />
                )}
              </div>
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            selected={date}
            onSelect={handleDateChange}
            numberOfMonths={2}
            showOutsideDays={false}
          />
        </PopoverContent>
      </Popover>
      {date && (
        <Button
          className="absolute top-2.5 right-3 size-5"
          variant={'ghost'}
          size={'icon'}
          onClick={handleClear}
        >
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}
