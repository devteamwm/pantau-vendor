import { StatusBadge } from '@/components/shared/StatusBadge';
import type { VendorQuoteRow } from '@/types/vendor';

interface VendorQuoteStatusBadgesProps {
  row: VendorQuoteRow;
}

export function VendorQuoteStatusBadges({ row }: VendorQuoteStatusBadgesProps) {
  const { quote, ongoing, archived } = row;

  return (
    <div className="flex flex-wrap gap-1.5">
      {quote.status === 'approved' && <StatusBadge tone="approved">ACC</StatusBadge>}
      {quote.status === 'rejected' && <StatusBadge tone="rejected">Gugur</StatusBadge>}
      {ongoing && <StatusBadge tone="ongoing">Berjalan</StatusBadge>}
      {archived && <StatusBadge tone="archived">Arsip</StatusBadge>}
    </div>
  );
}