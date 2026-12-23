import type { ReactNode } from 'react';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { usePagination } from '@/hooks/usePagination';
import type { HistoryPackage } from '@/types/history';
import type { Quote, Vendor } from '@/types/procurement';
import { PackageVendorsTable } from './PackageVendorsTable';

interface PackageVendorsCardProps {
  heading: ReactNode;
  quotes: Quote[];
  vendorMap: Map<string, Vendor>;
  onOpenVendor: (vendorId: string) => void;
}

export function PackageVendorsCard({ heading, quotes, vendorMap, onOpenVendor }: PackageVendorsCardProps) {
  const pagination = usePagination(quotes);

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="px-5 py-4">{heading}</div>
      <PaginatedTable pagination={pagination} className="border-t">
        <PackageVendorsTable
          quotes={pagination.pageItems}
          vendorMap={vendorMap}
          onOpenVendor={onOpenVendor}
        />
      </PaginatedTable>
    </section>
  );
}

interface PackageHeadingProps {
  pkg: HistoryPackage;
  vendorMap: Map<string, Vendor>;
}

export function PackageHeading({ pkg, vendorMap }: PackageHeadingProps) {
  const selectedName = pkg.approvedQuote
    ? (vendorMap.get(pkg.approvedQuote.vendorId)?.name ?? 'Vendor')
    : null;

  return (
    <h3 className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="text-lg font-bold">{pkg.categoryName}</span>
      <span className="text-xs">
        · {pkg.quotes.length} vendor
        {selectedName && ` · Terpilih: ${selectedName}`}
      </span>
    </h3>
  );
}