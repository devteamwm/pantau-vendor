import { StatusBadge } from '@/components/shared/StatusBadge';
import { ACK_STATUS_STYLES } from '@/config/projects';
import type { AckStatus } from '@/types/ack';

interface AckStatusBadgeProps {
  status: AckStatus;
}

export function AckStatusBadge({ status }: AckStatusBadgeProps) {
  const { label, tone } = ACK_STATUS_STYLES[status];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}