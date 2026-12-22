import type { ComponentProps } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { ActiveTab } from '@/types/procurement';
import { SidebarContent } from './SidebarContent';

type SidebarContentProps = ComponentProps<typeof SidebarContent>;

interface MobileSidebarProps extends SidebarContentProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileSidebar({
  open,
  onOpenChange,
  onNavigate,
  onSignOut,
  ...contentProps
}: MobileSidebarProps) {
  const handleNavigate = (tab: ActiveTab) => {
    onNavigate(tab);
    onOpenChange(false);
  };

  const handleSignOut = () => {
    onOpenChange(false);
    onSignOut();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-0 p-0 sm:max-w-72 lg:hidden">
        <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
        <SheetDescription className="sr-only">
          Navigasi utama aplikasi Pantau Vendor
        </SheetDescription>
        <SidebarContent
          {...contentProps}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      </SheetContent>
    </Sheet>
  );
}