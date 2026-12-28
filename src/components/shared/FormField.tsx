import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  description?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  optional = false,
  description,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('grid min-w-0 content-start gap-1.5', className)}>
      <div className="grid gap-0.5">
        <Label htmlFor={id}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
          {optional && <span className="font-normal text-muted-foreground"> (opsional)</span>}
        </Label>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}