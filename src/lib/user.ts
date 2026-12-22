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

export function formatActor(email: string | null | undefined): string {
  const name = email?.split('@')[0]?.trim();
  return name || '—';
}