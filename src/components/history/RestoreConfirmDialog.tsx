import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import type { RestoreTarget } from '@/types/history';

function describeRestore(target: RestoreTarget) {
  if (target.kind === 'project') {
    return {
      title: 'Pulihkan Proyek',
      description: `Proyek "${target.item.project.name}" akan dikembalikan ke daftar proyek aktif.`,
      confirmLabel: 'Pulihkan Proyek',
    };
  }
  return {
    title: 'Pulihkan Kategori',
    description: `Kategori "${target.item.categoryName}" pada proyek "${target.item.projectName}" akan dikembalikan ke daftar kategori aktif.`,
    confirmLabel: 'Pulihkan Kategori',
  };
}

interface RestoreConfirmDialogProps {
  target: RestoreTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  submitting: boolean;
}

export function RestoreConfirmDialog({
  target,
  open,
  onOpenChange,
  onConfirm,
  submitting,
}: RestoreConfirmDialogProps) {
  return (
    <ConfirmDialog
      {...describeRestore(target)}
      tone="primary"
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      submitting={submitting}
    />
  );
}