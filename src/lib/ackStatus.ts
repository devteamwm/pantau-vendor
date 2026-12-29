import type { AckStatus } from '@/types/ack';

export function getAckStatus(
  approvedCount: number,
  total: number,
  finished = false,
): AckStatus {
  if (finished) return 'finished';
  if (approvedCount === 0) return 'pending';
  return approvedCount >= total ? 'approved' : 'partial';
}