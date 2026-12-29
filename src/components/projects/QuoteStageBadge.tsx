import { StatusBadge } from '@/components/shared/StatusBadge';
import { QUOTE_STAGE_STYLES, REVISED_LABEL } from '@/config/projects';
import type { QuoteRow } from '@/types/project';

interface QuoteStageBadgeProps {
  row: Pick<QuoteRow, 'stage' | 'revised'>;
}

export function QuoteStageBadge({ row }: QuoteStageBadgeProps) {
  const { label, tone } = QUOTE_STAGE_STYLES[row.stage];

  return (
    <div className="grid justify-items-start gap-0.5">
      <StatusBadge tone={tone}>{label}</StatusBadge>
      {row.revised && <span className="text-[10px] text-muted-foreground">{REVISED_LABEL}</span>}
    </div>
  );
}