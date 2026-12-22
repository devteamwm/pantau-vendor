import { Fragment } from 'react';
import { Bell, Menu } from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import type { HeaderCrumb } from '@/types/layout';

interface AppHeaderProps {
  crumbs: HeaderCrumb[];
  onMenuClick: () => void;
}

export function AppHeader({ crumbs, onMenuClick }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-[75px] shrink-0 items-center justify-between gap-3 border-b bg-card px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Buka menu"
          onClick={onMenuClick}
          className="size-10 shrink-0 lg:hidden"
        >
          <Menu className="size-5" />
        </Button>
        <Breadcrumb>
          <BreadcrumbList className="flex-nowrap text-base font-semibold text-primary sm:gap-3">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <Fragment key={crumb.label}>
                  <BreadcrumbItem>
                    {isLast || !crumb.onClick ? (
                      <BreadcrumbPage className="font-semibold text-primary">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild className="text-primary">
                        <button type="button" onClick={crumb.onClick}>
                          {crumb.label}
                        </button>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!isLast && <BreadcrumbSeparator />}
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Notifikasi"
        className="size-11 shrink-0 rounded-xl bg-muted"
      >
        <Bell className="size-5" />
      </Button>
    </header>
  );
}