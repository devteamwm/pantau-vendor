import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatNumericDateId } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { SELECT_TRIGGER_HEIGHT_CLASS } from './fieldStyles';

interface DatePickerFieldProps {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
}

export function DatePickerField({
  value,
  onChange,
  placeholder = 'dd-mm-yyyy',
}: DatePickerFieldProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label="Filter tanggal"
          className={cn(
            SELECT_TRIGGER_HEIGHT_CLASS,
            'w-full justify-between gap-2 border-input bg-transparent px-3 font-normal hover:bg-transparent',
          )}
        >
          <span className="flex items-center gap-2">
            <CalendarIcon className="size-4 text-muted-foreground" />
            {value ? formatNumericDateId(value.toISOString()) : placeholder}
          </span>
          <ChevronDown className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar mode="single" selected={value} onSelect={onChange} />
      </PopoverContent>
    </Popover>
  );
}