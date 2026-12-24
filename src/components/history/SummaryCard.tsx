import type { ReactNode } from 'react';
import { CARD_CLASS, CARD_PADDING_CLASS, CARD_TITLE_CLASS } from '@/components/shared/cardStyles';
import { InfoField } from '@/components/shared/InfoField';
import { cn } from '@/lib/utils';

interface SummaryItem {
  label: string;
  value: ReactNode;
}

interface SummaryCardProps {
  title: string;
  items: SummaryItem[];
}

export function SummaryCard({ title, items }: SummaryCardProps) {
  return (
    <section className={cn(CARD_CLASS, CARD_PADDING_CLASS, 'space-y-4')}>
      <h2 className={CARD_TITLE_CLASS}>{title}</h2>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {items.map((item) => (
          <InfoField
            key={item.label}
            label={item.label}
            className="lg:border-l lg:px-4 lg:first:border-l-0 lg:first:pl-0"
          >
            {item.value}
          </InfoField>
        ))}
      </dl>
    </section>
  );
}