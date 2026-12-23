import type { ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  CARD_CLASS,
  CARD_DESCRIPTION_CLASS,
  CARD_PADDING_CLASS,
  CARD_TITLE_CLASS,
} from './cardStyles';

interface DataCardProps {
  title: string;
  description?: string;
  headerAction?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function DataCard({ title, description, headerAction, className, children }: DataCardProps) {
  return (
    <section className={cn(CARD_CLASS, CARD_PADDING_CLASS, 'space-y-4', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2 className={CARD_TITLE_CLASS}>{title}</h2>
          {description && <p className={CARD_DESCRIPTION_CLASS}>{description}</p>}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>
      <Separator />
      {children}
    </section>
  );
}