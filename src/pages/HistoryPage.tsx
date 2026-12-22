import { useEffect, useMemo, useState } from 'react';
import { HistoryPackageDetail } from '@/components/history/HistoryPackageDetail';
import { HistoryPackagesTab } from '@/components/history/HistoryPackagesTab';
import { HistoryProjectDetail } from '@/components/history/HistoryProjectDetail';
import { HistoryProjectsTab } from '@/components/history/HistoryProjectsTab';
import { RestoreConfirmDialog } from '@/components/history/RestoreConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { PillTabs } from '@/components/shared/PillTabs';
import { StatePanel } from '@/components/shared/StatePanel';
import { HISTORY_DESCRIPTION, HISTORY_VIEW_TABS } from '@/config/history';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { getErrorMessage } from '@/lib/errors';
import { buildHistoryPackages, buildHistoryProjects, packageKey } from '@/lib/history';
import type {
  HistoryDetailTarget,
  HistoryPackage,
  HistoryProject,
  HistoryView,
  RestoreTarget,
} from '@/types/history';
import type {
  Category,
  HistoryData,
  ToastMessage,
  UserRole,
  Vendor,
} from '@/types/procurement';

interface HistoryPageProps {
  role: UserRole;
  history: HistoryData | null;
  loading: boolean;
  error: string | null;
  categories: Category[];
  vendors: Vendor[];
  detail: HistoryDetailTarget | null;
  onOpenDetail: (target: HistoryDetailTarget) => void;
  onCloseDetail: () => void;
  onRetry: () => void;
  onRestoreProject: (projectId: string) => Promise<void>;
  onRestorePackage: (projectId: string, categoryId: string) => Promise<void>;
  onOpenActiveProjects: () => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function HistoryPage({
  role,
  history,
  loading,
  error,
  categories,
  vendors,
  detail,
  onOpenDetail,
  onCloseDetail,
  onRetry,
  onRestoreProject,
  onRestorePackage,
  onOpenActiveProjects,
  onNotify,
}: HistoryPageProps) {
  const [view, setView] = useState<HistoryView>('projects');
  const restoreDialog = useDialogState<RestoreTarget>();
  const restoring = useAsyncAction();

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  );
  const packages = useMemo(
    () => (history ? buildHistoryPackages(history, categories) : []),
    [history, categories],
  );
  const projects = useMemo(
    () => (history ? buildHistoryProjects(history, packages) : []),
    [history, packages],
  );

  const detailProject =
    detail?.kind === 'project'
      ? projects.find((item) => item.project.id === detail.projectId)
      : undefined;
  const detailPackage =
    detail?.kind === 'package'
      ? packages.find((item) => item.key === packageKey(detail.projectId, detail.categoryId))
      : undefined;
  const detailMissing = Boolean(history && detail && !detailProject && !detailPackage);

  useEffect(() => {
    if (detailMissing) onCloseDetail();
  }, [detailMissing, onCloseDetail]);

  const canRestoreProject = role === 'requester';
  const canRestorePackage = role === 'approver';

  const requestProjectRestore = (item: HistoryProject) =>
    restoreDialog.show({ kind: 'project', item });
  const requestPackageRestore = (item: HistoryPackage) =>
    restoreDialog.show({ kind: 'package', item });

  const handleRestore = async () => {
    const target = restoreDialog.item;
    if (!target) return;
    try {
      await restoring.run(() =>
        target.kind === 'project'
          ? onRestoreProject(target.item.project.id)
          : onRestorePackage(target.item.projectId, target.item.categoryId),
      );
      restoreDialog.setOpen(false);
      onCloseDetail();
    } catch (err) {
      onNotify(getErrorMessage(err, 'Gagal memulihkan data.'), 'error');
    }
  };

  if (!history) {
    return error ? (
      <StatePanel tone="error" message={error} actionLabel="Coba Lagi" onAction={onRetry} />
    ) : (
      <StatePanel message="Memuat riwayat arsip..." />
    );
  }

  const openPackageProject = (pkg: HistoryPackage) =>
    pkg.projectArchived
      ? onOpenDetail({ kind: 'project', projectId: pkg.projectId })
      : onOpenActiveProjects();

  let content;
  if (detailProject) {
    content = (
      <HistoryProjectDetail
        item={detailProject}
        vendorMap={vendorMap}
        canRestore={canRestoreProject}
        onRestore={() => requestProjectRestore(detailProject)}
      />
    );
  } else if (detailPackage) {
    content = (
      <HistoryPackageDetail
        pkg={detailPackage}
        vendorMap={vendorMap}
        canRestore={canRestorePackage && !detailPackage.projectArchived}
        onRestore={() => requestPackageRestore(detailPackage)}
        onOpenProject={() => openPackageProject(detailPackage)}
      />
    );
  } else {
    content = (
      <div className="space-y-6">
        <div className="space-y-4">
          <PageHeader
            eyebrow="PENGADAAN"
            title="History"
            description={HISTORY_DESCRIPTION}
          />
          <PillTabs tabs={HISTORY_VIEW_TABS} value={view} onChange={setView} />
        </div>
        {view === 'projects' ? (
          <HistoryProjectsTab
            items={projects}
            canRestore={canRestoreProject}
            onView={(item) => onOpenDetail({ kind: 'project', projectId: item.project.id })}
            onRestore={requestProjectRestore}
          />
        ) : (
          <HistoryPackagesTab
            items={packages}
            canRestore={canRestorePackage}
            onView={(item) =>
              onOpenDetail({
                kind: 'package',
                projectId: item.projectId,
                categoryId: item.categoryId,
              })
            }
            onRestore={requestPackageRestore}
          />
        )}
      </div>
    );
  }

  return (
    <>
      {content}
      {restoreDialog.item && (
        <RestoreConfirmDialog
          target={restoreDialog.item}
          open={restoreDialog.open}
          onOpenChange={restoreDialog.setOpen}
          onConfirm={() => void handleRestore()}
          submitting={restoring.pending}
        />
      )}
    </>
  );
}