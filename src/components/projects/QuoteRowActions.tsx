import {
  Archive,
  ArchiveRestore,
  Check,
  ClipboardCheck,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { RowActionButton } from '@/components/shared/RowActionButton';
import type { UserRole } from '@/types/procurement';
import type { QuoteRow, QuoteRowHandlers } from '@/types/project';

interface QuoteRowActionsProps {
  row: QuoteRow;
  role: UserRole;
  handlers: QuoteRowHandlers;
}

export function hasQuoteRowAction(row: QuoteRow, role: UserRole) {
  return !row.vendorArchived || role === 'requester';
}

export function QuoteRowActions({ row, role, handlers }: QuoteRowActionsProps) {
  const { stage, vendorArchived } = row;
  const reviewable = stage === 'pending' || stage === 'on_review';

  if (vendorArchived) {
    return role === 'requester' ? (
      <RowActionButton icon={ArchiveRestore} label="Pulihkan" onClick={() => handlers.onRestore(row)} />
    ) : null;
  }

  if (role === 'approver') {
    return (
      <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
        {reviewable && (
          <RowActionButton icon={ClipboardCheck} label="Review" onClick={() => handlers.onReview(row)} />
        )}
        {stage !== 'approved' && (
          <RowActionButton icon={Check} label="ACC" onClick={() => handlers.onApprove(row)} />
        )}
        {stage === 'approved' && (
          <RowActionButton
            icon={RotateCcw}
            label="Batalkan ACC"
            onClick={() => handlers.onCancelApproval(row)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
      <RowActionButton icon={Pencil} label="Edit" onClick={() => handlers.onEdit(row)} />
      {stage !== 'approved' && stage !== 'on_review' && stage !== 'rejected' && (
        <RowActionButton icon={Trash2} label="Hapus" onClick={() => handlers.onDelete(row)} />
      )}
      <RowActionButton icon={Archive} label="Arsipkan" onClick={() => handlers.onArchive(row)} />
    </div>
  );
}