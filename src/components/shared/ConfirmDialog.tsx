import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import type { ConfirmTone } from '@/types/confirm';

interface ToneStyle {
  buttonVariant: 'destructive' | 'default';
}

const TONE_STYLES: Record<ConfirmTone, ToneStyle> = {
  danger: { buttonVariant: 'destructive' },
  warning: { buttonVariant: 'default' },
  primary: { buttonVariant: 'default' },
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
  const { buttonVariant } = TONE_STYLES[tone];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-xl">
        <DialogHeader className="items-center px-10 text-center sm:text-center">
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">{description}</DialogDescription>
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