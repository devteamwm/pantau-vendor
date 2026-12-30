import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type StatusBadgeTone = 'approved' | 'rejected' | 'archived' | 'ongoing' | 'finished';

const TONE_CLASSES: Record<StatusBadgeTone, string> = {
  approved: 'bg-badge-approved',
  rejected: 'bg-badge-rejected',
  archived: 'bg-badge-archived',
  ongoing: 'bg-badge-ongoing',
  finished: 'bg-badge-finished',
};

interface StatusBadgeProps {
  tone: StatusBadgeTone;
  children: ReactNode;
}

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full border-transparent px-2.5 py-0.5 text-[10px] font-semibold text-foreground',
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </Badge>
  );
}