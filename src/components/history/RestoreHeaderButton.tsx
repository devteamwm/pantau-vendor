import { ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RestoreHeaderButtonProps {
  onClick: () => void;
}

export function RestoreHeaderButton({ onClick }: RestoreHeaderButtonProps) {
  return (
    <Button type="button" variant="outline" onClick={onClick} className="h-11 gap-2 bg-card px-8">
      <ArchiveRestore className="size-4" />
      Pulihkan
    </Button>
  );
}