import type { QuoteStatus } from '@/types/procurement';

export const ONGOING_STATUSES: QuoteStatus[] = ['waiting', 'submitted', 'negotiating'];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  waiting: 'Menunggu Penawaran Vendor',
  submitted: 'Penawaran Sudah Masuk',
  negotiating: 'Sedang Negosiasi',
  approved: 'ACC',
  rejected: 'Gugur',
};

export const QUOTE_STATUS_TEXT_CLASSES: Partial<Record<QuoteStatus, string>> = {
  waiting: 'text-urgency-high',
  submitted: 'text-urgency-medium',
  negotiating: 'text-urgency-low',
};