'use client';

import { DayPicker, type DayProps } from 'react-day-picker';
import { Badge } from '@/components/ui/badge';
import { isSameDay } from 'date-fns';

type MultiSelectCalendarProps = {
  selected: Date[];
  onSelect: (dates: Date[]) => void;
  availableDates: Date[];
} & Omit<React.ComponentProps<typeof DayPicker>, 'onSelect' | 'selected' | 'mode'>;

function DayWithDot(props: DayProps) {
  const isAvailable = props.displayMonth && props.date && props.displayMonth.getMonth() === props.date.getMonth();
  return (
    <div className="relative">
      <DayPicker.Day {...props} />
      {isAvailable && <div className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />}
    </div>
  );
}

export function MultiSelectCalendar({ selected, onSelect, availableDates, ...props }: MultiSelectCalendarProps) {
  
  const handleSelect = (dates: Date[] | undefined) => {
    onSelect(dates || []);
  };

  return (
    <div className="rounded-md border p-2 flex justify-center">
      <DayPicker
        {...props}
        mode="multiple"
        min={2}
        selected={selected}
        onSelect={handleSelect}
        modifiers={{
          available: availableDates,
        }}
        modifiersClassNames={{
          available: 'font-semibold',
        }}
        components={{
          Day: (dayProps) => {
            const isAvailable = availableDates.some(d => isSameDay(d, dayProps.date));
            if (isAvailable) {
              return <DayWithDot {...dayProps} />;
            }
            return <DayPicker.Day {...dayProps} />;
          },
        }}
      />
    </div>
  );
}
