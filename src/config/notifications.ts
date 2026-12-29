import {
  CircleCheck,
  ClipboardCheck,
  FilePlus2,
  Pencil,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationKind, NotificationTab } from '@/types/notification';
import type { UserRole } from '@/types/procurement';

export const NOTIFICATION_LIMIT = 30;

interface NotificationStyle {
  icon: LucideIcon;
  iconClass: string;
  recipients: UserRole[];
}

export const NOTIFICATION_STYLES: Record<NotificationKind, NotificationStyle> = {
  quote_submitted: { icon: FilePlus2, iconClass: 'bg-badge-archived', recipients: ['approver'] },
  quote_revised: { icon: Pencil, iconClass: 'bg-badge-ongoing', recipients: ['approver'] },
  quote_reviewed: { icon: ClipboardCheck, iconClass: 'bg-badge-ongoing', recipients: ['requester'] },
  quote_approved: { icon: CircleCheck, iconClass: 'bg-badge-approved', recipients: ['requester'] },
  approval_cancelled: { icon: RotateCcw, iconClass: 'bg-badge-rejected', recipients: ['requester'] },
};

export const NOTIFICATION_TABS: { key: NotificationTab; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'unread', label: 'Belum dibaca' },
];

export const NOTIFICATION_EMPTY_MESSAGES: Record<NotificationTab, string> = {
  all: 'Belum ada notifikasi.',
  unread: 'Tidak ada notifikasi yang belum dibaca.',
};