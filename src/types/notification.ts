export type NotificationKind =
  | 'quote_submitted'
  | 'quote_revised'
  | 'quote_reviewed'
  | 'quote_approved'
  | 'approval_cancelled';

export type NotificationTab = 'all' | 'unread';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  description: string;
  at: string;
  projectId: string;
  read: boolean;
}

export interface NotificationReadState {
  readAllAt: string | null;
  readIds: string[];
}