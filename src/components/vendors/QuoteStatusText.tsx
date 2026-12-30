import { QUOTE_STATUS_LABELS, QUOTE_STATUS_TEXT_CLASSES } from '@/config/quote';
import { cn } from '@/lib/utils';
import type { QuoteStatus } from '@/types/procurement';

interface QuoteStatusTextProps {
  status: QuoteStatus;
}

export function QuoteStatusText({ status }: QuoteStatusTextProps) {
  if (status === 'approved' || status === 'rejected') return null;

  const toneClass = QUOTE_STATUS_TEXT_CLASSES[status];

  if (!toneClass) return <span className="text-xs text-muted-foreground">—</span>;

  return (
    <span className={cn('text-[10px] font-semibold', toneClass)}>
      {QUOTE_STATUS_LABELS[status]}
    </span>
  );
}