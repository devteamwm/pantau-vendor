import { Star, Trash2 } from 'lucide-react';
import { ImageGallery } from '@/components/shared/ImageGallery';
import { RowActionButton } from '@/components/shared/RowActionButton';
import { getVendorRating } from '@/config/vendorComments';
import { formatDateTimeId } from '@/lib/dateTime';
import { formatActor } from '@/lib/user';
import type { VendorComment } from '@/types/vendorComment';

interface VendorCommentItemProps {
  comment: VendorComment;
  userNamesByEmail: Record<string, string>;
  canDelete: boolean;
  onDelete: () => void;
}

export function VendorCommentItem({
  comment,
  userNamesByEmail,
  canDelete,
  onDelete,
}: VendorCommentItemProps) {
  const rating = getVendorRating(comment.assessment);

  return (
    <li className="space-y-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 text-sm font-medium" aria-label={`Rating ${rating} dari 5`}>
            <Star className="size-4 text-amber-500" fill="currentColor" />
            {rating}/5
          </span>
          <span className="text-sm font-semibold">
            {formatActor(comment.createdBy, userNamesByEmail)}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            {formatDateTimeId(comment.createdAt)}
          </span>
        </div>
        {canDelete && <RowActionButton icon={Trash2} label="Hapus" onClick={onDelete} />}
      </div>
      <p className="break-words text-sm whitespace-pre-line">{comment.text}</p>
      <ImageGallery images={comment.images} label="Foto bukti" />
      {comment.documents && comment.documents.length > 0 && (
        <ul className="grid gap-2">
          {comment.documents.map((document, index) => (
            <li key={`${document.name}-${index}`}>
              <a
                href={document.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4"
              >
                {document.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}