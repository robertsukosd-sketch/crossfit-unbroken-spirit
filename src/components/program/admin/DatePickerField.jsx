import React, { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export default function DatePickerField({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const parsed = value ? parseISO(value) : null;
  const selected = parsed && isValid(parsed) ? parsed : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-700 bg-black px-3 py-2 text-left text-sm text-white focus:border-blue-500 focus:outline-none"
        >
          <span className={selected ? '' : 'text-zinc-500'}>
            {selected ? format(selected, 'EEEE, d MMMM yyyy', { locale: enUS }) : 'Pick a date'}
          </span>
          <CalendarIcon className="h-4 w-4 flex-shrink-0 text-sky-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            onChange(date ? format(date, 'yyyy-MM-dd') : '');
            setOpen(false);
          }}
          locale={enUS}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}