import { NOTIFICATION_STYLES } from '@/config/notifications';
import { formatDateTimeId } from '@/lib/dateTime';
import { cn } from '@/lib/utils';
import type { AppNotification } from '@/types/notification';

interface NotificationItemProps {
  item: AppNotification;
  onSelect: (item: AppNotification) => void;
}

export function NotificationItem({ item, onSelect }: NotificationItemProps) {
  const { icon: Icon, iconClass } = NOTIFICATION_STYLES[item.kind];

  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={cn(
          'flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-muted',
          !item.read && 'bg-background',
        )}
      >
        <span
          className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', iconClass)}
        >
          <Icon className="size-4" />
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-sm font-bold text-primary">{item.title}</span>
          <span className="text-xs">{item.description}</span>
          <span className="text-[10px] tabular-nums text-muted-foreground">
            {formatDateTimeId(item.at)}
          </span>
        </span>
        {!item.read && (
          <span
            role="img"
            aria-label="Belum dibaca"
            className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
          />
        )}
      </button>
    </li>
  );
}