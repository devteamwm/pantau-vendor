import type { ReactNode } from 'react';
import { NAVIGATION_ITEMS } from '@/config/navigation';
import type { ActiveTab, UserProfile } from '@/types/procurement';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';

interface AppLayoutProps {
  user: UserProfile;
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function AppLayout({ user, activeTab, onNavigate, onSignOut, children }: AppLayoutProps) {
  const title = NAVIGATION_ITEMS.find((item) => item.key === activeTab)?.label ?? '';

  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar
        user={user}
        activeTab={activeTab}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader title={title} />
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}