import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RowActionButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

export function RowActionButton({ icon: Icon, label, onClick }: RowActionButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      className="h-7 gap-1 px-2 text-xs"
    >
      <Icon className="size-3" />
      {label}
    </Button>
  );
}