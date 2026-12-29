import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface InfoFieldProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function InfoField({ label, className, children }: InfoFieldProps) {
  return (
    <div className={cn('grid gap-1', className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="grid gap-1 break-words text-sm">{children}</dd>
    </div>
  );
}