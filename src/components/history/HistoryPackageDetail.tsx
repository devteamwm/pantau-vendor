import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { buildPackageTimeline } from '@/lib/history';
import type { HistoryPackage } from '@/types/history';
import type { Category, Vendor } from '@/types/procurement';
import type { ReviewSnapshot } from '@/types/review';
import { ActivityTimeline } from './ActivityTimeline';
import { ArchiveBanner } from './ArchiveBanner';
import { HistoryStatusBadge } from './HistoryStatusBadge';
import { PackageVendorsCard } from './PackageVendorsCard';
import { RestoreHeaderButton } from './RestoreHeaderButton';
import { SummaryCard } from './SummaryCard';

interface HistoryPackageDetailProps {
  pkg: HistoryPackage;
  vendorMap: Map<string, Vendor>;
  categories: Category[];
  userNamesByEmail: Record<string, string>;
  reviews: ReviewSnapshot;
  canRestore: boolean;
  onRestore: () => void;
  onOpenProject: () => void;
}

export function HistoryPackageDetail({
  pkg,
  vendorMap,
  categories,
  userNamesByEmail,
  reviews,
  canRestore,
  onRestore,
  onOpenProject,
}: HistoryPackageDetailProps) {
  const timeline = useMemo(
    () => buildPackageTimeline(pkg, vendorMap, userNamesByEmail),
    [pkg, vendorMap, userNamesByEmail],
  );
  const selectedName = pkg.approvedQuote
    ? (vendorMap.get(pkg.approvedQuote.vendorId)?.name ?? 'Vendor')
    : null;

  const summary = [
    { label: 'Status', value: <HistoryStatusBadge status={pkg.status} /> },
    { label: 'Vendor', value: pkg.quotes.length },
    {
      label: 'Vendor terpilih',
      value: selectedName ? <span className="font-semibold">{selectedName}</span> : '—',
    },
    {
      label: 'Proyek',
      value: (
        <Button
          type="button"
          variant="link"
          onClick={onOpenProject}
          className="h-auto w-fit p-0 text-xs underline"
        >
          {pkg.projectName}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ArchiveBanner
        subject="Kategori"
        archivedAt={pkg.archivedAt}
        archivedBy={pkg.archivedBy}
        userNamesByEmail={userNamesByEmail}
      />

      <PageHeader
        eyebrow={`DETAIL KATEGORI / ${pkg.projectName.toUpperCase()}`}
        title={pkg.categoryName}
        badge={<StatusBadge tone="archived">Arsip</StatusBadge>}
        description={`Proyek ${pkg.projectName}`}
        action={canRestore ? <RestoreHeaderButton onClick={onRestore} /> : undefined}
      />

      <SummaryCard title="Ringkasan kategori" items={summary} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <PackageVendorsCard
          heading={<h2 className="text-lg font-bold text-primary">Vendor di kategori ini</h2>}
          quotes={pkg.quotes}
          vendorMap={vendorMap}
          categories={categories}
          packageName={pkg.categoryName}
          projectName={pkg.projectName}
          userNamesByEmail={userNamesByEmail}
          reviews={reviews}
        />
        <ActivityTimeline title="Riwayat proyek" events={timeline} />
      </div>
    </div>
  );
}