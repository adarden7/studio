
'use client';

import { DayPicker, type DayProps } from 'react-day-picker';
import { isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

type MultiSelectCalendarProps = {
  selected: Date[];
  onSelect: (dates: Date[]) => void;
  availableDates: Date[];
} & Omit<React.ComponentProps<typeof DayPicker>, 'onSelect' | 'selected' | 'mode'>;


export function MultiSelectCalendar({ selected, onSelect, availableDates, ...props }: MultiSelectCalendarProps) {
  
  const handleSelect = (dates: Date[] | undefined) => {
    onSelect(dates || []);
  };

  const dayIsAvailable = (date: Date) => availableDates.some(d => isSameDay(d, date));
  
  function DayWithDot(dayProps: DayProps) {
    const isAvailable = dayIsAvailable(dayProps.date);
    return (
      <div
        className={cn(
          "relative flex items-center justify-center h-full w-full",
          {'font-semibold': isAvailable}
        )}
      >
        <span>{dayProps.date.getDate()}</span>
        {isAvailable && (
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-primary" />
        )}
      </div>
    );
  }

  return (
    <div className="rounded-md border p-2 flex justify-center">
      <DayPicker
        {...props}
        mode="multiple"
        min={0}
        selected={selected}
        onSelect={handleSelect}
        modifiers={{
          available: dayIsAvailable,
        }}
        classNames={{
          day: cn(
            buttonVariants({ variant: "ghost" }),
            "h-10 w-10 p-0"
          ),
          day_selected: cn(
            buttonVariants({ variant: "default" }),
            "h-10 w-10 p-0 font-normal opacity-100 hover:bg-primary"
          ),
          day_today: "bg-accent text-accent-foreground",
          day_outside: "text-muted-foreground/50",
          day_disabled: "text-muted-foreground/50",
        }}
        components={{
          Day: DayWithDot,
        }}
        disabled={(date) => !dayIsAvailable(date) && !isSameDay(new Date(), date) || props.disabled}
      />
    </div>
  );
}

    