import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { NAVIGATION_ITEMS } from '@/config/navigation';
import type { ActiveTab, UserProfile } from '@/types/procurement';
import { BrandLogo } from './BrandLogo';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarUserCard } from './SidebarUserCard';

interface SidebarContentProps {
  user: UserProfile;
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onSignOut: () => void;
}

export function SidebarContent({ user, activeTab, onNavigate, onSignOut }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col px-4 py-5">
      <BrandLogo />
      <Separator className="my-5" />

      <nav aria-label="Navigasi utama" className="flex flex-col gap-1.5">
        {NAVIGATION_ITEMS.map((item) => (
          <SidebarNavItem
            key={item.key}
            item={item}
            active={item.key === activeTab}
            onSelect={() => onNavigate(item.key)}
          />
        ))}
      </nav>

      <div className="mt-auto">
        <Separator className="mb-5" />
        <SidebarUserCard user={user} />
        <Button
          type="button"
          variant="ghost"
          onClick={onSignOut}
          className="mt-4 h-10 w-full justify-start gap-3 px-3 text-sm font-medium text-primary"
        >
          <LogOut className="size-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}