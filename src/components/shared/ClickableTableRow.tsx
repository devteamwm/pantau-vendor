import type { ComponentProps, KeyboardEvent, MouseEvent } from 'react';
import { TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

type ClickableTableRowProps = Omit<
  ComponentProps<typeof TableRow>,
  'onClick' | 'onKeyDown' | 'tabIndex'
> & {
  onActivate: () => void;
};

function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    Boolean(target.closest('a, button, input, select, textarea, [role="button"], [role="link"]'))
  );
}

export function ClickableTableRow({
  onActivate,
  className,
  ...props
}: ClickableTableRowProps) {
  const handleClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (!isInteractiveTarget(event.target)) onActivate();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (
      event.target !== event.currentTarget ||
      isInteractiveTarget(event.target) ||
      (event.key !== 'Enter' && event.key !== ' ')
    ) {
      return;
    }
    event.preventDefault();
    onActivate();
  };

  return (
    <TableRow
      {...props}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
        className,
      )}
    />
  );
}
