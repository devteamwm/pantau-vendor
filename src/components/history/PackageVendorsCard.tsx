import { useMemo, useState, type ReactNode } from 'react';
import { VendorQuoteDialog } from '@/components/projects/VendorQuoteDialog';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { usePagination } from '@/hooks/usePagination';
import { buildProjectPackages, buildQuoteActivity } from '@/lib/projects';
import type { HistoryPackage } from '@/types/history';
import type { Category, Quote, Vendor } from '@/types/procurement';
import type { ReviewSnapshot } from '@/types/review';
import { PackageVendorsTable } from './PackageVendorsTable';

interface PackageVendorsCardProps {
  heading: ReactNode;
  quotes: Quote[];
  vendorMap: Map<string, Vendor>;
  categories: Category[];
  packageName: string;
  projectName: string;
  userNamesByEmail: Record<string, string>;
  reviews: ReviewSnapshot;
}

export function PackageVendorsCard({
  heading,
  quotes,
  vendorMap,
  categories,
  packageName,
  projectName,
  userNamesByEmail,
  reviews,
}: PackageVendorsCardProps) {
  const [detailQuoteId, setDetailQuoteId] = useState<string | null>(null);
  const rows = useMemo(
    () =>
      buildProjectPackages(quotes, categories, vendorMap, reviews.quotes).flatMap(
        (pkg) => pkg.rows,
      ),
    [quotes, categories, vendorMap, reviews.quotes],
  );
  const pagination = usePagination(rows);
  const detailRow = rows.find((row) => row.quote.id === detailQuoteId) ?? null;
  const vendorCategoryName =
    categories.find((category) => category.id === detailRow?.vendor?.categoryId)?.name ??
    'Tanpa Kategori';

  return (
    <>
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="px-5 py-4">{heading}</div>
        <PaginatedTable pagination={pagination} className="border-t">
          <PackageVendorsTable rows={pagination.pageItems} onViewQuote={setDetailQuoteId} />
        </PaginatedTable>
      </section>
      <VendorQuoteDialog
        row={detailRow}
        open={detailRow !== null}
        onOpenChange={(open) => {
          if (!open) setDetailQuoteId(null);
        }}
        packageName={packageName}
        projectName={projectName}
        vendorCategoryName={vendorCategoryName}
        userNamesByEmail={userNamesByEmail}
        state={detailRow ? reviews.quotes[detailRow.quote.id] : undefined}
        events={
          detailRow
            ? buildQuoteActivity(detailRow.quote, vendorMap, reviews.activity, userNamesByEmail)
            : []
        }
      />
    </>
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