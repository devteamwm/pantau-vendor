import { useState, type ReactNode } from 'react';
import { NAVIGATION_ITEMS } from '@/config/navigation';
import type { HeaderCrumb } from '@/types/layout';
import type { ActiveTab, UserProfile } from '@/types/procurement';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { MobileSidebar } from './MobileSidebar';

interface AppLayoutProps {
  user: UserProfile;
  activeTab: ActiveTab;
  breadcrumbs?: HeaderCrumb[];
  headerActions?: ReactNode;
  onNavigate: (tab: ActiveTab) => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function AppLayout({
  user,
  activeTab,
  breadcrumbs,
  headerActions,
  onNavigate,
  onSignOut,
  children,
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const title = NAVIGATION_ITEMS.find((item) => item.key === activeTab)?.label ?? '';
  const crumbs = breadcrumbs ?? [{ label: title }];

  const sidebarProps = { user, activeTab, onNavigate, onSignOut };

  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar {...sidebarProps} />
      <MobileSidebar
        {...sidebarProps}
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          crumbs={crumbs}
          actions={headerActions}
          onMenuClick={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}