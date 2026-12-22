import { StatusBadge, type StatusBadgeTone } from '@/components/shared/StatusBadge';
import type { HistoryStatus } from '@/types/history';

const STATUS_STYLES: Record<HistoryStatus, { label: string; tone: StatusBadgeTone }> = {
  approved: { label: 'Sudah ACC', tone: 'approved' },
  pending: { label: 'Belum ACC', tone: 'archived' },
};

interface HistoryStatusBadgeProps {
  status: HistoryStatus;
}

export function HistoryStatusBadge({ status }: HistoryStatusBadgeProps) {
  const { label, tone } = STATUS_STYLES[status];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}