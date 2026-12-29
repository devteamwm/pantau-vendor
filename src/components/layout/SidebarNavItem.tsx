import { Button } from '@/components/ui/button';
import type { NavigationItem } from '@/config/navigation';
import { cn } from '@/lib/utils';

interface SidebarNavItemProps {
  item: NavigationItem;
  active: boolean;
  onSelect: () => void;
}

export function SidebarNavItem({ item, active, onSelect }: SidebarNavItemProps) {
  const Icon = item.icon;

  return (
    <Button
      type="button"
      variant={active ? 'default' : 'ghost'}
      aria-current={active ? 'page' : undefined}
      onClick={onSelect}
      className={cn(
        'h-10 w-full justify-start gap-3 px-3 text-sm font-medium',
        !active && 'text-primary',
      )}
    >
      <Icon className="size-4" />
      {item.label}
    </Button>
  );
}