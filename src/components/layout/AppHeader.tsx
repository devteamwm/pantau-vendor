import { Fragment, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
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
  actions?: ReactNode;
}

export function AppHeader({ crumbs, onMenuClick, actions }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-[calc(5.25rem+1px)] shrink-0 items-center justify-between gap-3 border-b bg-card px-4 sm:px-8">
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
          <BreadcrumbList className="flex-nowrap text-sm font-semibold text-primary sm:gap-3">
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
                      <BreadcrumbLink
                        asChild
                        className="cursor-pointer text-primary transition-colors hover:text-primary hover:underline underline-offset-4"
                      >
                        <button
                          type="button"
                          aria-label={`Kembali ke ${crumb.label}`}
                          onClick={crumb.onClick}
                        >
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
      {actions}
    </header>
  );
}