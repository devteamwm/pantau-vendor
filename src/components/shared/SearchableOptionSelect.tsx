import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import type { FilterOption } from '@/config/filters';
import { cn } from '@/lib/utils';

export const SEARCHABLE_OPTION_THRESHOLD = 7;

interface SearchableOptionSelectProps<T extends string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: FilterOption<T>[];
  placeholder: string;
  disabled?: boolean;
  className?: string;
}

export function SearchableOptionSelect<T extends string>({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
}: SearchableOptionSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();
  const selectedOption = options.find((option) => option.value === value);
  const normalizedQuery = query.trim().toLocaleLowerCase('id');
  const filteredOptions = options.filter((option) =>
    `${option.label} ${option.value}`
      .toLocaleLowerCase('id')
      .includes(normalizedQuery),
  );
  const searchLabel = placeholder.replace(/^pilih\s+/i, '');

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filteredOptions.length, open]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    setQuery('');
    if (nextOpen) {
      const selectedIndex = options.findIndex((option) => option.value === value);
      setActiveIndex(Math.max(0, selectedIndex));
    } else {
      setActiveIndex(0);
    }
  };

  const selectOption = (nextValue: T) => {
    onChange(nextValue);
    handleOpenChange(false);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!filteredOptions.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % filteredOptions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(
        (index) => (index - 1 + filteredOptions.length) % filteredOptions.length,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const activeOption = filteredOptions[activeIndex];
      if (activeOption) selectOption(activeOption.value);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={placeholder}
          aria-controls={listboxId}
          disabled={disabled}
          className={cn(
            'flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
        >
          <span
            className={cn(
              'min-w-0 flex-1 truncate text-left',
              !selectedOption && 'text-muted-foreground',
            )}
          >
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchRef.current?.focus();
        }}
        className="w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex items-center border-b px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            ref={searchRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
              if (listRef.current) listRef.current.scrollTop = 0;
            }}
            onKeyDown={handleSearchKeyDown}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={
              filteredOptions.length
                ? `${listboxId}-option-${activeIndex}`
                : undefined
            }
            aria-label={`Cari ${searchLabel.toLocaleLowerCase('id')}`}
            placeholder={`Cari ${searchLabel.toLocaleLowerCase('id')}...`}
            className="h-10 border-0 bg-transparent pl-2 shadow-none focus-visible:ring-0"
          />
        </div>
        <div
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={placeholder}
          className="max-h-60 overflow-y-auto p-1"
        >
          {filteredOptions.length ? (
            filteredOptions.map((option, index) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(option.value)}
                  className={cn(
                    'flex min-h-9 w-full items-start justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors',
                    activeIndex === index
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-accent hover:text-accent-foreground',
                  )}
                >
                  <span className="min-w-0 flex-1 whitespace-normal leading-5 [overflow-wrap:anywhere]">
                    {option.label}
                  </span>
                  {isSelected && (
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })
          ) : (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Tidak ada pilihan yang cocok.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
