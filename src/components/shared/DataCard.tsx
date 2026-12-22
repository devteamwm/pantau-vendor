import type { ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';

interface DataCardProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function DataCard({ title, description, children }: DataCardProps) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-primary">{title}</h2>
        {description && <p className="text-xs text-foreground">{description}</p>}
      </div>
      <Separator />
      {children}
    </section>
  );
}