import { ArchiveRestore, Eye } from 'lucide-react';
import { RowActionButton } from '@/components/shared/RowActionButton';

interface HistoryRowActionsProps {
  onView: () => void;
  onRestore?: () => void;
}

export function HistoryRowActions({ onView, onRestore }: HistoryRowActionsProps) {
  return (
    <div className="flex items-center gap-1.5">
      <RowActionButton icon={Eye} label="Lihat" onClick={onView} />
      {onRestore && <RowActionButton icon={ArchiveRestore} label="Pulihkan" onClick={onRestore} />}
    </div>
  );
}