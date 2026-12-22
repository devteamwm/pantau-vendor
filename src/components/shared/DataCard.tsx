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
  className?: string;
  children: ReactNode;
}

export function DataCard({ title, description, className, children }: DataCardProps) {
  return (
    <section className={cn(CARD_CLASS, CARD_PADDING_CLASS, 'space-y-4', className)}>
      <div className="space-y-1">
        <h2 className={CARD_TITLE_CLASS}>{title}</h2>
        {description && <p className={CARD_DESCRIPTION_CLASS}>{description}</p>}
      </div>
      <Separator />
      {children}
    </section>
  );
}