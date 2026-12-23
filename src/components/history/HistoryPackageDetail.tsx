import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { buildPackageTimeline } from '@/lib/history';
import type { HistoryPackage } from '@/types/history';
import type { Vendor } from '@/types/procurement';
import { ActivityTimeline } from './ActivityTimeline';
import { ArchiveBanner } from './ArchiveBanner';
import { HistoryStatusBadge } from './HistoryStatusBadge';
import { PackageVendorsCard } from './PackageVendorsCard';
import { RestoreHeaderButton } from './RestoreHeaderButton';
import { SummaryCard } from './SummaryCard';

interface HistoryPackageDetailProps {
  pkg: HistoryPackage;
  vendorMap: Map<string, Vendor>;
  userNamesByEmail: Record<string, string>;
  canRestore: boolean;
  onRestore: () => void;
  onOpenProject: () => void;
  onOpenVendor: (vendorId: string) => void;
}

export function HistoryPackageDetail({
  pkg,
  vendorMap,
  userNamesByEmail,
  canRestore,
  onRestore,
  onOpenProject,
  onOpenVendor,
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
        subject={pkg.archivedSeparately ? 'Kategori' : 'Proyek'}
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
          onOpenVendor={onOpenVendor}
        />
        <ActivityTimeline title="Riwayat proyek" events={timeline} />
      </div>
    </div>
  );
}