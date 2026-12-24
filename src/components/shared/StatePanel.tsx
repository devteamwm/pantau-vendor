import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StatePanelProps {
  message: string;
  tone?: 'default' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

export function StatePanel({ message, tone = 'default', actionLabel, onAction }: StatePanelProps) {
  const isError = tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-10 text-center text-sm',
        isError ? 'border-destructive/30 text-destructive' : 'text-muted-foreground',
      )}
    >
      <p>{message}</p>
      {actionLabel && onAction && (
        <Button type="button" variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}