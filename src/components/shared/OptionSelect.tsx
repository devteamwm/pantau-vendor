import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FilterOption } from '@/config/filters';
import { cn } from '@/lib/utils';
import {
  SEARCHABLE_OPTION_THRESHOLD,
  SearchableOptionSelect,
} from './SearchableOptionSelect';
import { SELECT_TRIGGER_HEIGHT_CLASS } from './fieldStyles';

interface OptionSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder: string;
  disabled?: boolean;
  className?: string;
  searchable?: boolean;
}

export function OptionSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
  searchable = false,
}: OptionSelectProps) {
  if (searchable && options.length >= SEARCHABLE_OPTION_THRESHOLD) {
    return (
      <SearchableOptionSelect
        id={id}
        value={value}
        onChange={onChange}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
      />
    );
  }

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className={cn(SELECT_TRIGGER_HEIGHT_CLASS, 'w-full', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}