import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Archive,
  Check,
  Clock3,
  FilePlus2,
  FolderPlus,
  MessageSquareText,
  RotateCcw,
  SearchX,
  UserRound,
} from 'lucide-react';
import { SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { formatShortDateId } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { TimelineEvent } from '@/types/history';

interface ActivityListProps {
  events: TimelineEvent[];
  footerAction?: ReactNode;
  alwaysShowOtherFilter?: boolean;
  emptyDescription?: string;
  variant?: 'project' | 'vendor';
}

const BASE_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'submitted', label: 'Penawaran' },
  { key: 'approved', label: 'Persetujuan' },
] as const;

type ActivityFilter = (typeof BASE_FILTERS)[number]['key'] | 'other';

export function eventStyle(event: TimelineEvent) {
  const suffix = event.id.split(':').at(-1);
  const kind = 'kind' in event ? event.kind : undefined;

  if (kind === 'approval_cancelled') {
    return {
      group: 'approved',
      label: 'ACC dibatalkan',
      icon: RotateCcw,
      color: 'bg-amber-50 text-amber-800',
    };
  }
  if (suffix === 'approved' || kind === 'quote_approved') {
    return {
      group: 'approved',
      label: 'Disetujui',
      icon: Check,
      color: 'bg-emerald-50 text-emerald-700',
    };
  }
  if (suffix === 'submitted' || kind === 'quote_submitted') {
    return {
      group: 'submitted',
      label: 'Penawaran masuk',
      icon: FilePlus2,
      color: 'bg-blue-50 text-blue-700',
    };
  }
  if (suffix === 'archived') {
    return {
      group: 'other',
      label: 'Diarsipkan',
      icon: Archive,
      color: 'bg-slate-100 text-slate-600',
    };
  }
  if (suffix === 'created') {
    return {
      group: 'other',
      label: 'Proyek dibuat',
      icon: FolderPlus,
      color: 'bg-primary/5 text-primary',
    };
  }
  if (kind === 'quote_reviewed') {
    return {
      group: 'other',
      label: 'Review',
      icon: MessageSquareText,
      color: 'bg-violet-50 text-violet-700',
    };
  }
  if (kind === 'quote_revised') {
    return {
      group: 'other',
      label: 'Revisi',
      icon: RotateCcw,
      color: 'bg-amber-50 text-amber-800',
    };
  }
  return {
    group: 'other',
    label: 'Aktivitas',
    icon: Clock3,
    color: 'bg-primary/5 text-primary',
  };
}

export function hasReviewOrRevisionEvent(event: TimelineEvent) {
  if (!('kind' in event)) return false;
  return event.kind === 'quote_reviewed' || event.kind === 'quote_revised';
}

export function ActivityList({
  events,
  footerAction,
  alwaysShowOtherFilter = true,
  emptyDescription = 'Aktivitas akan muncul di sini.',
  variant = 'project',
}: ActivityListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const sorted = useMemo(
    () =>
      [...events].sort(
        (a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0),
      ),
    [events],
  );
  const showOtherFilter =
    alwaysShowOtherFilter || sorted.some(hasReviewOrRevisionEvent);
  const filters = showOtherFilter
    ? [...BASE_FILTERS, { key: 'other' as const, label: 'Lainnya' }]
    : BASE_FILTERS;
  const vendorVariant = variant === 'vendor';
  const matching = sorted.filter((event) => {
    const needle = query.trim().toLocaleLowerCase('id');
    return (
      (filter === 'all' || eventStyle(event).group === filter) &&
      `${event.title} ${event.actor} ${formatShortDateId(event.at)}`
        .toLocaleLowerCase('id')
        .includes(needle)
    );
  });
  const groups = new Map<string, TimelineEvent[]>();
  for (const event of matching) {
    const date = formatShortDateId(event.at) || 'Tanggal tidak tersedia';
    groups.set(date, [...(groups.get(date) ?? []), event]);
  }

  const scrollToTop = () => scrollRef.current?.scrollTo({ top: 0 });
  const reset = () => {
    setQuery('');
    setFilter('all');
    scrollToTop();
  };

  return (
    <>
      {events.length > 0 && (
        <div
          className={cn(
            'shrink-0 space-y-3 px-5 sm:px-6',
            vendorVariant ? 'py-5' : 'border-b py-4',
          )}
        >
          <SearchInput
            value={query}
            onChange={(value) => {
              setQuery(value);
              scrollToTop();
            }}
            placeholder="Cari aktivitas atau nama..."
          />
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter jenis aktivitas"
          >
            {filters.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                  scrollToTop();
                }}
                className={cn(
                  'rounded-full px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                  vendorVariant
                    ? 'min-h-11 px-4 text-sm'
                    : 'min-h-10 text-xs',
                  filter === key
                    ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/20'
                    : 'text-muted-foreground hover:bg-muted hover:text-primary',
                )}
              >
                {label}{' '}
                <span className="ml-1 tabular-nums opacity-75">
                  {key === 'all'
                    ? sorted.length
                    : sorted.filter((event) => eventStyle(event).group === key)
                      .length}
                </span>
              </button>
            ))}
          </div>
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-1 text-muted-foreground',
              vendorVariant ? 'text-[13px]' : 'text-xs',
            )}
          >
            <span role="status">
              {matching.length} aktivitas
              {vendorVariant ? ', Terbaru dahulu' : ' · Terbaru dahulu'}
            </span>
            {(query || filter !== 'all') && (
              <Button
                variant="ghost"
                className="h-9 px-2 text-xs"
                onClick={reset}
              >
                Reset filter
              </Button>
            )}
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        role="region"
        aria-label="Daftar aktivitas"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 focus-visible:outline-2 focus-visible:outline-ring sm:px-6"
        style={{ scrollbarGutter: 'stable' }}
      >
        {events.length === 0 ? (
          <div className="rounded-lg bg-muted/60 px-4 py-6 text-center">
            <Clock3
              className="mx-auto mb-3 size-6 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">Belum ada aktivitas</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {emptyDescription}
            </p>
          </div>
        ) : matching.length === 0 ? (
          <div className="rounded-xl border border-dashed px-4 py-7 text-center">
            <SearchX
              className="mx-auto mb-3 size-6 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">Aktivitas tidak ditemukan</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Coba kata kunci lain atau tampilkan semua jenis aktivitas.
            </p>
            <Button variant="outline" className="mt-4 h-10" onClick={reset}>
              Reset pencarian & filter
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            {[...groups].map(([date, entries], index) => {
              return (
                <div key={date}>
                  <div className={index === 0 ? "top-0" : "sticky border-t -top-4 z-10 mb-3 flex items-center gap-3 bg-card py-2"}>
                    <h3
                      className={cn(
                        'shrink-0 font-semibold text-muted-foreground',
                        vendorVariant ? 'text-[13px]' : 'text-xs',
                      )}
                    >
                      {date}
                    </h3>
                    <span
                      className="h-px flex-1 bg-border/60"
                      aria-hidden="true"
                    />
                  </div>
                  <ol className="space-y-0">
                    {entries.map((event, index) => {
                      const style = eventStyle(event);
                      const Icon = style.icon;
                      const latest = event === sorted[0];
                      return (
                        <li
                          key={event.id}
                          className="relative flex gap-3 pb-4 last:pb-0"
                        >
                          {index < entries.length - 1 && (
                            <span
                              className="absolute bottom-0 left-4 top-8 w-px bg-border/70"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={cn(
                              'relative flex size-8 shrink-0 items-center justify-center rounded-full',
                              style.color,
                            )}
                          >
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1 pb-1 pt-1">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <p
                                className={cn(
                                  'min-w-0 break-words font-medium leading-5',
                                  vendorVariant ? 'text-[15px]' : 'text-sm',
                                )}
                              >
                                {event.title}
                              </p>
                              {latest && (
                                <span className="rounded-full bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary">
                                  Terbaru
                                </span>
                              )}
                            </div>
                            <p
                              className={cn(
                                'mt-1.5 flex items-start gap-1.5 leading-5 text-muted-foreground',
                                vendorVariant ? 'text-[13px]' : 'text-xs',
                              )}
                            >
                              <UserRound
                                className="mt-0.5 size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="min-w-0 break-words">
                                Oleh {event.actor}
                              </span>
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div
        className={cn(
          'flex shrink-0 items-center gap-3 border-t px-5 py-3 sm:px-6',
          footerAction ? 'justify-between' : 'justify-start',
        )}
      >
        <p className="text-xs text-muted-foreground">
          {query.trim() || filter !== 'all'
            ? `${matching.length} dari ${events.length} aktivitas`
            : 'Seluruh aktivitas ditampilkan'}
        </p>
        {footerAction}
      </div>
    </>
  );
}
