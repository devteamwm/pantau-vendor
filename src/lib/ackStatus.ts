import type { AckStatus } from '@/types/ack';

export function getAckStatus(approvedCount: number, total: number): AckStatus {
  if (approvedCount === 0) return 'pending';
  return approvedCount >= total ? 'approved' : 'partial';
}