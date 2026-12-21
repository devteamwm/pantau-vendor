import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wide text-primary">{eyebrow}</p>
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}