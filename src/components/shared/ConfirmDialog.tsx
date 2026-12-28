import { CircleCheck, TriangleAlert, type LucideIcon } from 'lucide-react';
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
import type { ConfirmTone } from '@/types/confirm';

interface ToneStyle {
  icon: LucideIcon;
  iconClass: string;
  buttonVariant: 'destructive' | 'default';
}

const TONE_STYLES: Record<ConfirmTone, ToneStyle> = {
  danger: { icon: TriangleAlert, iconClass: 'text-destructive', buttonVariant: 'destructive' },
  warning: { icon: TriangleAlert, iconClass: 'text-primary', buttonVariant: 'default' },
  primary: { icon: CircleCheck, iconClass: 'text-primary', buttonVariant: 'default' },
};

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  submitting?: boolean;
  tone?: ConfirmTone;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  submitting = false,
  tone = 'danger',
}: ConfirmDialogProps) {
  const { icon: Icon, iconClass, buttonVariant } = TONE_STYLES[tone];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-2xl">
        <DialogHeader className="items-center px-10 text-center sm:text-center">
          <Icon className={cn('size-14', iconClass)} strokeWidth={1.5} />
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
          <DialogDescription className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
            <span className="block font-semibold text-foreground">
              Apakah Anda yakin ingin melanjutkan?
            </span>
            <span className="block">{description}</span>
          </DialogDescription>
        </DialogHeader>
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
          <Button
            type="button"
            variant={buttonVariant}
            disabled={submitting}
            onClick={onConfirm}
            className="h-11"
          >
            {submitting ? 'Memproses...' : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}