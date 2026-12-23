import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataCard } from '@/components/shared/DataCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { getVendorRating, VENDOR_RATINGS } from '@/config/vendorComments';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { getErrorMessage } from '@/lib/errors';
import type { ToastMessage, UserRole } from '@/types/procurement';
import type { VendorComment, VendorCommentFormValues } from '@/types/vendorComment';
import { VendorCommentFormDialog } from './VendorCommentFormDialog';
import { VendorCommentItem } from './VendorCommentItem';

interface VendorCommentsCardProps {
  role: UserRole;
  currentUserEmail: string;
  userNamesByEmail: Record<string, string>;
  comments: VendorComment[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAdd: (values: VendorCommentFormValues) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function VendorCommentsCard({
  role,
  currentUserEmail,
  userNamesByEmail,
  comments,
  loading,
  error,
  onRetry,
  onAdd,
  onRemove,
  onNotify,
}: VendorCommentsCardProps) {
  const canWrite = role === 'requester';
  const formDialog = useDialogState<VendorComment>();
  const deleteDialog = useDialogState<VendorComment>();
  const deleting = useAsyncAction();

  const counts = useMemo(
    () =>
      VENDOR_RATINGS.map((rating) => ({
        rating,
        total: comments.filter((comment) => getVendorRating(comment.assessment) === rating).length,
      })).filter((item) => item.total > 0),
    [comments],
  );

  const handleAdd = async (values: VendorCommentFormValues) => {
    await onAdd(values);
    onNotify('Ulasan vendor berhasil ditambahkan.');
  };

  const handleDelete = async () => {
    const target = deleteDialog.item;
    if (!target) return;
    try {
      await deleting.run(() => onRemove(target.id));
      onNotify('Ulasan berhasil dihapus.');
      deleteDialog.setOpen(false);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Gagal menghapus ulasan.'), 'error');
    }
  };

  let body;
  if (loading) {
    body = <p className="text-sm text-muted-foreground">Memuat ulasan...</p>;
  } else if (error) {
    body = (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 px-4 py-3 text-sm text-destructive"
      >
        <span>{error}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Coba Lagi
        </Button>
      </div>
    );
  } else if (comments.length === 0) {
    body = <p className="text-sm text-muted-foreground">Belum ada ulasan untuk vendor ini.</p>;
  } else {
    body = (
      <ul className="divide-y">
        {comments.map((comment) => (
          <VendorCommentItem
            key={comment.id}
            comment={comment}
            userNamesByEmail={userNamesByEmail}
            canDelete={canWrite && comment.createdBy === currentUserEmail}
            onDelete={() => deleteDialog.show(comment)}
          />
        ))}
      </ul>
    );
  }

  return (
    <>
      <DataCard
        title="Ulasan vendor"
        description="Catatan kualitas pekerjaan vendor beserta foto atau dokumen bukti dari Requester."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {counts.map((item) => (
              <StatusBadge
                key={item.rating}
                tone={item.rating <= 2 ? 'rejected' : item.rating === 3 ? 'archived' : 'approved'}
              >
                {item.total} × {item.rating} bintang
              </StatusBadge>
            ))}
          </div>
          {canWrite && (
            <Button type="button" onClick={() => formDialog.show()} className="h-10 gap-2 px-6">
              <Plus className="size-4" />
              Ulasan
            </Button>
          )}
        </div>
        {body}
      </DataCard>

      {canWrite && (
        <VendorCommentFormDialog
          open={formDialog.open}
          onOpenChange={formDialog.setOpen}
          onSubmit={handleAdd}
        />
      )}

      {deleteDialog.item && (
        <ConfirmDialog
          open={deleteDialog.open}
          onOpenChange={deleteDialog.setOpen}
          title="Hapus Ulasan"
          description="Ulasan beserta foto buktinya akan dihapus permanen."
          confirmLabel="Hapus Ulasan"
          onConfirm={() => void handleDelete()}
          submitting={deleting.pending}
        />
      )}
    </>
  );
}