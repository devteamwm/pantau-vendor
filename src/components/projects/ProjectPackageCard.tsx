import { Archive, Plus } from 'lucide-react';
import {
  CARD_CLASS,
  CARD_PADDING_CLASS,
  CARD_TITLE_CLASS,
} from '@/components/shared/cardStyles';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/usePagination';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/procurement';
import type { ProjectPackage, QuoteRowHandlers } from '@/types/project';
import { PackageQuotesTable } from './PackageQuotesTable';

interface ProjectPackageCardProps {
  pkg: ProjectPackage;
  role: UserRole;
  readOnly: boolean;
  handlers: QuoteRowHandlers;
  onAddQuote: () => void;
  onArchive: () => void;
}

export function ProjectPackageCard({
  pkg,
  role,
  readOnly,
  handlers,
  onAddQuote,
  onArchive,
}: ProjectPackageCardProps) {
  const pagination = usePagination(pkg.rows);
  const selectedName = pkg.approvedRow ? (pkg.approvedRow.vendor?.name ?? 'Vendor') : null;
  const canArchive = role === 'requester' && !readOnly;

  return (
    <section className={cn(CARD_CLASS, 'overflow-hidden')}>
      <div className={cn('flex items-center justify-between gap-3', CARD_PADDING_CLASS)}>
        <h3 className="flex flex-wrap items-baseline gap-x-2">
          <span className={CARD_TITLE_CLASS}>{pkg.categoryName}</span>
          <span className="text-xs">
            · {pkg.vendorCount} vendor
            {selectedName && ` · Terpilih: ${selectedName}`}
          </span>
        </h3>
        {canArchive && (
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onArchive}
              className="h-7 gap-1 bg-card px-3 text-xs"
            >
              <Archive className="size-3" />
              Arsipkan
            </Button>
            <Button type="button" size="sm" onClick={onAddQuote} className="h-7 gap-1 px-3 text-xs">
              <Plus className="size-3" />
              Penawaran
            </Button>
          </div>
        )}
      </div>
      <PaginatedTable pagination={pagination} className="border-t">
        <PackageQuotesTable
          rows={pagination.pageItems}
          role={role}
          readOnly={readOnly}
          handlers={handlers}
        />
      </PaginatedTable>
    </section>
  );
}