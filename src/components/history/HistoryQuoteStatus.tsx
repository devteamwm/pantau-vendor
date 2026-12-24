import { StatusBadge } from '@/components/shared/StatusBadge';
import { QuoteStatusText } from '@/components/vendors/QuoteStatusText';
import type { QuoteStatus } from '@/types/procurement';

interface HistoryQuoteStatusProps {
  status: QuoteStatus;
}

export function HistoryQuoteStatus({ status }: HistoryQuoteStatusProps) {
  if (status === 'approved') return <StatusBadge tone="approved">ACC</StatusBadge>;
  if (status === 'rejected') return <StatusBadge tone="rejected">Gugur</StatusBadge>;
  return <QuoteStatusText status={status} />;
}