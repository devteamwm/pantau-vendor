import type { ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';

interface DataCardProps {
  title: string;
  children: ReactNode;
}

export function DataCard({ title, children }: DataCardProps) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-6">
      <h2 className="text-lg font-bold text-primary">{title}</h2>
      <Separator />
      {children}
    </section>
  );
}