import { useCallback, useMemo, useState } from 'react';
import { buildNotifications, type NotificationSource } from '@/lib/notifications';
import { readStorage, writeStorage } from '@/lib/storage';
import type { NotificationReadState } from '@/types/notification';

const STORAGE_PREFIX = 'pantau-vendor:notifications:';
const EMPTY_READ_STATE: NotificationReadState = { readAllAt: null, readIds: [] };

export function useNotifications(email: string, source: NotificationSource) {
  const storageKey = `${STORAGE_PREFIX}${email}`;
  const [readState, setReadState] = useState<NotificationReadState>(() =>
    readStorage(storageKey, EMPTY_READ_STATE),
  );
  const { role, quotes, vendors, projects, categories, activity } = source;

  const notifications = useMemo(
    () => buildNotifications({ role, quotes, vendors, projects, categories, activity }, readState),
    [role, quotes, vendors, projects, categories, activity, readState],
  );
  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications],
  );

  const save = useCallback(
    (next: NotificationReadState) => {
      setReadState(next);
      writeStorage(storageKey, next);
    },
    [storageKey],
  );

  const markRead = useCallback(
    (id: string) => {
      if (readState.readIds.includes(id)) return;
      save({ ...readState, readIds: [...readState.readIds, id] });
    },
    [readState, save],
  );

  const markAllRead = useCallback(
    () => save({ readAllAt: new Date().toISOString(), readIds: [] }),
    [save],
  );

  return { notifications, unreadCount, markRead, markAllRead };
}