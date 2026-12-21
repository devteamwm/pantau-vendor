import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AppHeaderProps {
  title: string;
}

export function AppHeader({ title }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-[75px] shrink-0 items-center justify-between border-b bg-card px-8">
      <h2 className="text-base font-semibold text-primary">{title}</h2>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Notifikasi"
        className="size-11 rounded-xl bg-muted"
      >
        <Bell className="size-5" />
      </Button>
    </header>
  );
}