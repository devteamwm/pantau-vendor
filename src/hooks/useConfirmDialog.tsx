import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { getErrorMessage } from '@/lib/errors';
import type { ConfirmRequest } from '@/types/confirm';

export function useConfirmDialog(onError: (message: string) => void) {
  const dialog = useDialogState<ConfirmRequest>();
  const { pending, run } = useAsyncAction();

  const handleConfirm = async () => {
    const request = dialog.item;
    if (!request) return;
    try {
      await run(request.onConfirm);
      dialog.setOpen(false);
    } catch (err) {
      onError(getErrorMessage(err, 'Aksi gagal diproses.'));
    }
  };

  const element = dialog.item ? (
    <ConfirmDialog
      open={dialog.open}
      onOpenChange={dialog.setOpen}
      title={dialog.item.title}
      description={dialog.item.description}
      confirmLabel={dialog.item.confirmLabel}
      tone={dialog.item.tone}
      onConfirm={() => void handleConfirm()}
      submitting={pending}
    />
  ) : null;

  return { confirm: dialog.show, element };
}