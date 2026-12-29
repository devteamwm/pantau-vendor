import { ArchiveRestore } from 'lucide-react';
import { RowActionButton } from '@/components/shared/RowActionButton';

interface HistoryRowActionsProps {
  onRestore?: () => void;
}

export function HistoryRowActions({ onRestore }: HistoryRowActionsProps) {
  return (
    <div className="flex items-center gap-1.5">
      {onRestore && <RowActionButton icon={ArchiveRestore} label="Pulihkan" onClick={onRestore} />}
    </div>
  );
}