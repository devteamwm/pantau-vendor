import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useNotifications } from '@/hooks/useNotifications';
import type { NotificationSource } from '@/lib/notifications';
import type { AppNotification } from '@/types/notification';
import { NotificationPanel } from './NotificationPanel';

interface NotificationCenterProps extends NotificationSource {
  email: string;
  onOpenProject: (projectId: string) => void;
}

export function NotificationCenter({ email, onOpenProject, ...source }: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications(email, source);

  const handleSelect = (item: AppNotification) => {
    markRead(item.id);
    setOpen(false);
    onOpenProject(item.projectId);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
          className="relative size-11 shrink-0 rounded-xl bg-muted"
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(28rem,calc(100vw-2rem))] p-0">
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          onSelect={handleSelect}
          onMarkAllRead={markAllRead}
        />
      </PopoverContent>
    </Popover>
  );
}