import { cn } from '@/lib/utils';
import { CARD_CLASS, CARD_PADDING_CLASS } from './cardStyles';

interface StatCardProps {
  title: string;
  value: string | number;
  caption: string;
  active?: boolean;
  onClick?: () => void;
}

const BASE_CLASS = cn(CARD_CLASS, CARD_PADDING_CLASS, 'space-y-1 text-left');

export function StatCard({ title, value, caption, active = false, onClick }: StatCardProps) {
  const content = (
    <>
      <p className="text-sm font-bold text-primary">{title}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-foreground">{caption}</p>
    </>
  );

  if (!onClick) return <div className={BASE_CLASS}>{content}</div>;

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        BASE_CLASS,
        'w-full transition-colors hover:border-primary/50',
        active && 'border-primary ring-1 ring-primary',
      )}
    >
      {content}
    </button>
  );
}