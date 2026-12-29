import { useMemo, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataCard } from '@/components/shared/DataCard';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getVendorRating, VENDOR_RATINGS } from '@/config/vendorComments';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { getErrorMessage } from '@/lib/errors';
import type { ToastMessage, UserRole } from '@/types/procurement';
import type { VendorComment, VendorCommentFormValues, VendorRating } from '@/types/vendorComment';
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
  onRemove: (id: string) => Promise<boolean>;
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
  const [selectedRating, setSelectedRating] = useState<VendorRating | 'all'>('all');

  const counts = useMemo(
    () =>
      VENDOR_RATINGS.map((rating) => ({
        rating,
        total: comments.filter((comment) => getVendorRating(comment.assessment) === rating).length,
      })),
    [comments],
  );
  const averageRating =
    comments.length > 0
      ? comments.reduce((total, comment) => total + getVendorRating(comment.assessment), 0) /
        comments.length
      : null;
  const filteredComments = useMemo(
    () =>
      selectedRating === 'all'
        ? comments
        : comments.filter((comment) => getVendorRating(comment.assessment) === selectedRating),
    [comments, selectedRating],
  );

  const handleAdd = async (values: VendorCommentFormValues) => {
    await onAdd(values);
    onNotify('Ulasan vendor berhasil ditambahkan.');
  };

  const handleDelete = async () => {
    const target = deleteDialog.item;
    if (!target) return;
    try {
      const storageCleaned = await deleting.run(() => onRemove(target.id));
      onNotify(
        storageCleaned
          ? 'Ulasan berhasil dihapus.'
          : 'Ulasan dihapus, tetapi sebagian file bukti belum berhasil dihapus.',
        storageCleaned ? 'success' : 'error',
      );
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
  } else if (filteredComments.length === 0) {
    body = (
      <p className="text-sm text-muted-foreground">
        Belum ada ulasan dengan rating {selectedRating} bintang.
      </p>
    );
  } else {
    body = (
      <ul className="divide-y">
        {filteredComments.map((comment) => (
          <VendorCommentItem
            key={comment.id}
            comment={comment}
            userNamesByEmail={userNamesByEmail}
            canDelete={
              canWrite &&
              comment.createdBy.toLowerCase() === currentUserEmail.toLowerCase()
            }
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
        headerAction={
          canWrite ? (
            <Button type="button" onClick={() => formDialog.show()} className="h-10 gap-2 px-6">
              <Plus className="size-4" />
              Ulasan
            </Button>
          ) : undefined
        }
      >
        {!loading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Star className="size-4 text-amber-500" fill="currentColor" />
              <span className="font-semibold tabular-nums">
                {averageRating === null ? '—' : averageRating.toFixed(1)} / 5
              </span>
              <span className="text-muted-foreground">· {comments.length} ulasan</span>
            </div>

            {comments.length > 0 && (
              <Select
                value={String(selectedRating)}
                onValueChange={(value) => {
                  if (value === 'all') {
                    setSelectedRating('all');
                    return;
                  }
                  const rating = VENDOR_RATINGS.find((item) => String(item) === value);
                  if (rating) setSelectedRating(rating);
                }}
              >
                <SelectTrigger aria-label="Filter ulasan berdasarkan bintang" className="h-9 w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua rating ({comments.length})</SelectItem>
                  {counts.map((item) => (
                    <SelectItem key={item.rating} value={String(item.rating)}>
                      {item.rating} bintang ({item.total})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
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