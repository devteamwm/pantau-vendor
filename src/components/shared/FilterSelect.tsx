import { useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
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
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const displayValue = value === ALL_FILTER_VALUE ? label : selectedLabel;
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id');
    if (!normalizedQuery) return options;
    return options.filter((option) =>
      option.label.toLocaleLowerCase('id').includes(normalizedQuery),
    );
  }, [options, query]);

  if (searchable) {
    return (
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setQuery('');
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              SELECT_TRIGGER_HEIGHT_CLASS,
              'flex w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
            )}
          >
            <span className="truncate">{displayValue}</span>
            <ChevronDown className="size-4 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="bottom"
          avoidCollisions={false}
          className="w-[var(--radix-popover-trigger-width)] min-w-52 p-0"
        >
          <div className="border-b p-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Cari ${label.toLocaleLowerCase('id')}...`}
                aria-label={`Cari ${label.toLocaleLowerCase('id')}`}
                className="h-9 pl-9"
              />
            </div>
          </div>
          <div role="listbox" aria-label={label} className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                {label} tidak ditemukan.
              </p>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="relative flex w-full cursor-default items-center rounded-sm py-2 pr-8 pl-2 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
                >
                  {option.label}
                  {option.value === value && (
                    <Check className="absolute right-2 size-4" aria-hidden="true" />
                  )}
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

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
          {displayValue}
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