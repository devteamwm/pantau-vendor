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
    <ol className="ml-1.5 border-l border-foreground">
      {events.map((event, index) => (
        <li key={event.id} className="relative pb-6 pl-5 last:pb-0">
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-1 -left-[6.5px] size-3 rounded-full',
              index === 0 ? 'bg-primary' : 'bg-foreground',
            )}
          />
          <p className="text-sm font-semibold">{event.title}</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {formatNumericDateId(event.at)} · oleh {event.actor}
          </p>
        </li>
      ))}
    </ol>
  );
}