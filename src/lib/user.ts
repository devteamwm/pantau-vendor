import type { UserRole } from '@/types/procurement';

export const ROLE_LABELS: Record<UserRole, string> = {
  requester: 'Requester',
  approver: 'Approver',
};

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}