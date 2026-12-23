import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  headerClassName?: string;
  onSubmit: () => void;
  submitting?: boolean;
  submitLabel?: string;
  contentClassName?: string;
  children: ReactNode;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  headerClassName,
  onSubmit,
  submitting = false,
  submitLabel = 'Simpan',
  contentClassName,
  children,
}: FormDialogProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn('max-h-[90vh] gap-5 overflow-y-auto sm:max-w-xl', contentClassName)}
      >
        <DialogHeader className={cn('text-center sm:text-center', headerClassName)}>
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
          <DialogDescription className={description ? undefined : 'sr-only'}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <form onSubmit={handleSubmit} className="grid gap-5">
          <div className="grid gap-2">{children}</div>
          <Separator />
          <div className="grid grid-cols-2 gap-4">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
              className="h-11"
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting} className="h-11">
              {submitting ? 'Menyimpan...' : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}