import { formatNumericDateId } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { TimelineEvent } from '@/types/history';

interface TimelineListProps {
  events: TimelineEvent[];
}

export function TimelineList({ events }: TimelineListProps) {
  if (events.length === 0) {
    return <p className="text-xs text-muted-foreground">Belum ada aktivitas.</p>;
  }

  return (
    <ol className="ml-1.5">
      {events.map((event, index) => (
        <li
          key={event.id}
          className="relative grid grid-cols-[0px_minmax(0,1fr)] gap-x-5 pb-6 last:pb-0"
        >
          {index < events.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute -bottom-2.5 left-0 top-2.5 w-px bg-foreground"
            />
          )}
          <span
            aria-hidden="true"
            className={cn(
              'relative z-10 -left-1.5 mt-1 size-3 rounded-full',
              index === 0 ? 'bg-primary' : 'bg-foreground',
            )}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-5">{event.title}</p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {formatNumericDateId(event.at)} · oleh {event.actor}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}