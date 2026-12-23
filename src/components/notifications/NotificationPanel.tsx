import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NOTIFICATION_EMPTY_MESSAGES, NOTIFICATION_TABS } from '@/config/notifications';
import type { AppNotification, NotificationTab } from '@/types/notification';
import { NotificationItem } from './NotificationItem';

const TAB_CLASS =
  'group text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none';

interface NotificationPanelProps {
  notifications: AppNotification[];
  unreadCount: number;
  onSelect: (item: AppNotification) => void;
  onMarkAllRead: () => void;
}

export function NotificationPanel({
  notifications,
  unreadCount,
  onSelect,
  onMarkAllRead,
}: NotificationPanelProps) {
  const [tab, setTab] = useState<NotificationTab>('all');
  const visible = tab === 'unread' ? notifications.filter((item) => !item.read) : notifications;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h2 className="text-lg font-bold">Notifikasi</h2>
        <Button
          type="button"
          variant="link"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
          className="h-auto p-0 text-xs font-medium text-foreground"
        >
          Tandai semua dibaca
        </Button>
      </div>

      <div className="px-5 py-4">
        <Tabs value={tab} onValueChange={(value) => setTab(value as NotificationTab)}>
          <TabsList className="grid h-11 w-full grid-cols-2 border bg-card p-1">
            {NOTIFICATION_TABS.map((item) => (
              <TabsTrigger key={item.key} value={item.key} className={TAB_CLASS}>
                {item.label}
                {item.key === 'unread' && unreadCount > 0 && (
                  <span className="ml-2 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground group-data-[state=active]:bg-primary-foreground group-data-[state=active]:text-primary">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {visible.length === 0 ? (
        <p className="border-t px-5 py-10 text-center text-sm text-muted-foreground">
          {NOTIFICATION_EMPTY_MESSAGES[tab]}
        </p>
      ) : (
        <ul className="max-h-[26rem] overflow-y-auto border-t">
          {visible.map((item) => (
            <NotificationItem key={item.id} item={item} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </div>
  );
}