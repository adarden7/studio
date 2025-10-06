'use client';

import { DayPicker, type DayProps } from 'react-day-picker';
import { Badge } from '@/components/ui/badge';
import { isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

type MultiSelectCalendarProps = {
  selected: Date[];
  onSelect: (dates: Date[]) => void;
  availableDates: Date[];
} & Omit<React.ComponentProps<typeof DayPicker>, 'onSelect' | 'selected' | 'mode'>;

function DayWithDot(props: DayProps) {
  return (
    <div className="relative">
      <DayPicker.Day {...props} />
      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />
    </div>
  );
}

export function MultiSelectCalendar({ selected, onSelect, availableDates, ...props }: MultiSelectCalendarProps) {
  
  const handleSelect = (dates: Date[] | undefined) => {
    onSelect(dates || []);
  };

  const dayIsAvailable = (date: Date) => availableDates.some(d => isSameDay(d, date));

  return (
    <div className="rounded-md border p-2 flex justify-center">
      <DayPicker
        {...props}
        mode="multiple"
        min={2}
        selected={selected}
        onSelect={handleSelect}
        modifiers={{
          available: dayIsAvailable,
        }}
        classNames={{
            day_selected: cn(
              buttonVariants({ variant: "default" }),
              "h-9 w-9 p-0 font-normal"
            ),
            day: cn(
              buttonVariants({ variant: "ghost" }),
              "h-9 w-9 p-0 font-normal"
            ),
        }}
        components={{
          Day: (dayProps) => {
            if (dayIsAvailable(dayProps.date)) {
              return <DayWithDot {...dayProps} />;
            }
            return <DayPicker.Day {...dayProps} />;
          },
        }}
      />
    </div>
  );
}
