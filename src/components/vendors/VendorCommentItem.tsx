import { Trash2 } from 'lucide-react';
import { ImageGallery } from '@/components/shared/ImageGallery';
import { RowActionButton } from '@/components/shared/RowActionButton';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ASSESSMENT_LABELS, ASSESSMENT_TONES } from '@/config/vendorComments';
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
  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={ASSESSMENT_TONES[comment.assessment]}>
            {ASSESSMENT_LABELS[comment.assessment]}
          </StatusBadge>
          <span className="text-xs font-semibold">
            {formatActor(comment.createdBy, userNamesByEmail)}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            {formatDateTimeId(comment.createdAt)}
          </span>
        </div>
        {canDelete && <RowActionButton icon={Trash2} label="Hapus" onClick={onDelete} />}
      </div>
      <p className="text-sm whitespace-pre-line">{comment.text}</p>
      <ImageGallery images={comment.images} label="Foto bukti" />
    </li>
  );
}