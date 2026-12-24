import { StatusBadge, type StatusBadgeTone } from '@/components/shared/StatusBadge';
import type { VendorListItem } from '@/types/vendor';

const NO_OFFERS_LABEL = 'Belum ada penawaran';
const NO_ACTIVE_OFFERS_LABEL = 'Tidak ada penawaran berjalan';

interface OfferBadge {
  tone: StatusBadgeTone;
  count: number;
  label: string;
}

interface VendorOfferBadgesProps {
  item: VendorListItem;
}

export function VendorOfferBadges({ item }: VendorOfferBadgesProps) {
  const badges: OfferBadge[] = [
    { tone: 'approved', count: item.approvedCount, label: 'Terpilih' },
    { tone: 'ongoing', count: item.ongoingCount, label: 'Berjalan' },
    { tone: 'archived', count: item.archivedCount, label: 'Arsip' },
  ];
  const visibleBadges = badges.filter((badge) => badge.count > 0);

  if (visibleBadges.length === 0) {
    return (
      <span className="text-xs">{item.hasQuotes ? NO_ACTIVE_OFFERS_LABEL : NO_OFFERS_LABEL}</span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {visibleBadges.map((badge) => (
        <StatusBadge key={badge.tone} tone={badge.tone}>
          {badge.count} {badge.label}
        </StatusBadge>
      ))}
    </div>
  );
}