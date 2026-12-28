import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ALL_FILTER_VALUE, type FilterOption } from '@/config/filters';
import { cn } from '@/lib/utils';
import {
  SEARCHABLE_OPTION_THRESHOLD,
  SearchableOptionSelect,
} from './SearchableOptionSelect';
import { SELECT_TRIGGER_HEIGHT_CLASS } from './fieldStyles';

interface FilterSelectProps<T extends string> {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
  searchable?: boolean;
  matchTriggerWidth?: boolean;
}

export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  searchable = false,
  matchTriggerWidth = false,
}: FilterSelectProps<T>) {
  const selectedLabel = options.find((option) => option.value === value)?.label;

  if (searchable && options.length >= SEARCHABLE_OPTION_THRESHOLD) {
    return (
      <SearchableOptionSelect
        value={value}
        onChange={onChange}
        options={options}
        placeholder={label}
      />
    );
  }

  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger aria-label={label} className={cn(SELECT_TRIGGER_HEIGHT_CLASS, 'w-full')}>
        <SelectValue placeholder={label}>
          {value === ALL_FILTER_VALUE ? label : selectedLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className={matchTriggerWidth ? 'w-[var(--radix-select-trigger-width)]' : undefined}
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}