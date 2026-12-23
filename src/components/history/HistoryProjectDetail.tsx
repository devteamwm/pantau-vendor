import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatePanel } from '@/components/shared/StatePanel';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TextLink } from '@/components/shared/TextLink';
import { buildProjectTimeline } from '@/lib/history';
import { sanitizeExternalUrl } from '@/lib/formatters';
import { formatActor } from '@/lib/user';
import type { HistoryProject } from '@/types/history';
import type { Vendor } from '@/types/procurement';
import { ActivityTimeline } from './ActivityTimeline';
import { ArchiveBanner } from './ArchiveBanner';
import { HistoryStatusBadge } from './HistoryStatusBadge';
import { PackageHeading, PackageVendorsCard } from './PackageVendorsCard';
import { RestoreHeaderButton } from './RestoreHeaderButton';
import { SummaryCard } from './SummaryCard';

interface HistoryProjectDetailProps {
  item: HistoryProject;
  vendorMap: Map<string, Vendor>;
  userNamesByEmail: Record<string, string>;
  canRestore: boolean;
  onRestore: () => void;
  onOpenVendor: (vendorId: string) => void;
}

export function HistoryProjectDetail({
  item,
  vendorMap,
  userNamesByEmail,
  canRestore,
  onRestore,
  onOpenVendor,
}: HistoryProjectDetailProps) {
  const { project, packages, approvedCount, status } = item;
  const timeline = useMemo(
    () => buildProjectTimeline(item, vendorMap, userNamesByEmail),
    [item, vendorMap, userNamesByEmail],
  );
  const sheetUrl = sanitizeExternalUrl(project.comparisonSheetUrl);

  const summary = [
    { label: 'Status', value: <HistoryStatusBadge status={status} /> },
    { label: 'Kategori', value: `${packages.length} kategori` },
    { label: 'Disetujui', value: `${approvedCount} kategori` },
    {
      label: 'Lembar perbandingan',
      value: sheetUrl ? (
        <TextLink href={sheetUrl} className="text-xs">
          Google Sheets
        </TextLink>
      ) : (
        '—'
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ArchiveBanner
        subject="Proyek"
        archivedAt={project.archivedAt}
        archivedBy={project.archivedBy}
        userNamesByEmail={userNamesByEmail}
      />

      <PageHeader
        eyebrow="DETAIL PROYEK"
        title={project.name}
        badge={<StatusBadge tone="archived">Arsip</StatusBadge>}
        description={`Diajukan oleh ${formatActor(project.createdBy, userNamesByEmail)}`}
        action={canRestore ? <RestoreHeaderButton onClick={onRestore} /> : undefined}
      />

      <SummaryCard title="Ringkasan proyek" items={summary} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          {packages.length === 0 ? (
            <StatePanel message="Proyek ini belum memiliki kategori." />
          ) : (
            packages.map((pkg) => (
              <PackageVendorsCard
                key={pkg.key}
                heading={<PackageHeading pkg={pkg} vendorMap={vendorMap} />}
                quotes={pkg.quotes}
                vendorMap={vendorMap}
                onOpenVendor={onOpenVendor}
              />
            ))
          )}
        </div>
        <ActivityTimeline title="Riwayat proyek" events={timeline} />
      </div>
    </div>
  );
}