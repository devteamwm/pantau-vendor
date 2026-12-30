import { useEffect, useMemo, useState } from 'react';
import { Archive, CheckCircle2, Pencil, Plus, Undo2 } from 'lucide-react';
import { ActivityTimeline } from '@/components/history/ActivityTimeline';
import { ArchiveBanner } from '@/components/history/ArchiveBanner';
import { RestoreHeaderButton } from '@/components/history/RestoreHeaderButton';
import { SummaryCard } from '@/components/history/SummaryCard';
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog';
import { ProjectPackageCard } from '@/components/projects/ProjectPackageCard';
import { QuoteFormDialog } from '@/components/projects/QuoteFormDialog';
import { QuoteStageCards } from '@/components/projects/QuoteStageCards';
import { ReviewDialog } from '@/components/projects/ReviewDialog';
import { VendorQuoteDialog } from '@/components/projects/VendorQuoteDialog';
import { AckStatusBadge } from '@/components/shared/AckStatusBadge';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatePanel } from '@/components/shared/StatePanel';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TextLink } from '@/components/shared/TextLink';
import { Button } from '@/components/ui/button';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useDialogState } from '@/hooks/useDialogState';
import { getAckStatus } from '@/lib/ackStatus';
import { confirmRequests } from '@/lib/confirmRequests';
import { sanitizeExternalUrl } from '@/lib/formatters';
import {
  buildProjectActivity,
  buildProjectPackages,
  buildQuoteActivity,
  countStages,
  filterPackagesByStage,
  getVisibleQuotes,
} from '@/lib/projects';
import { mergeQuotes } from '@/lib/quotes';
import { formatActor } from '@/lib/user';
import type {
  Category,
  Project,
  Quote,
  ToastMessage,
  UserRole,
  Vendor,
} from '@/types/procurement';
import type {
  HistorySource,
  ProjectDetailActions,
  ProjectPackage,
  QuoteRow,
  QuoteRowHandlers,
  QuoteStage,
} from '@/types/project';
import type { ReviewFormValues, ReviewSnapshot } from '@/types/review';

interface ProjectDetailPageProps {
  role: UserRole;
  userNamesByEmail: Record<string, string>;
  project: Project;
  activeProjects: Project[];
  categories: Category[];
  vendors: Vendor[];
  quotes: Quote[];
  history: HistorySource;
  reviews: ReviewSnapshot;
  actions: ProjectDetailActions;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function ProjectDetailPage({
  role,
  userNamesByEmail,
  project,
  activeProjects,
  categories,
  vendors,
  quotes,
  history,
  reviews,
  actions,
  onNotify,
}: ProjectDetailPageProps) {
  const isRequester = role === 'requester';
  const readOnly = Boolean(project.archivedAt || project.finishedAt);
  const isFinished = Boolean(project.finishedAt);
  const { quotes: historyQuotes, loading: historyLoading, error: historyError, load } = history;

  const [stageFilter, setStageFilter] = useState<QuoteStage | null>(null);
  const [detailQuoteId, setDetailQuoteId] = useState<string | null>(null);
  const [quoteDefaultCategoryId, setQuoteDefaultCategoryId] = useState<string>();
  const projectForm = useDialogState<Project>();
  const quoteForm = useDialogState<Quote>();
  const reviewDialog = useDialogState<QuoteRow>();
  const { confirm, element: confirmElement } = useConfirmDialog((message) =>
    onNotify(message, 'error'),
  );

  useEffect(() => {
    if (project.archivedAt && !historyQuotes && !historyLoading && !historyError) load();
  }, [project.archivedAt, historyQuotes, historyLoading, historyError, load]);

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  );
  const projectQuotes = useMemo(
    () => getVisibleQuotes(project, mergeQuotes(historyQuotes, quotes)),
    [project, historyQuotes, quotes],
  );
  const packages = useMemo(
    () => buildProjectPackages(projectQuotes, categories, vendorMap, reviews.quotes),
    [projectQuotes, categories, vendorMap, reviews.quotes],
  );
  const allRows = useMemo(() => packages.flatMap((pkg) => pkg.rows), [packages]);
  const counts = useMemo(() => countStages(allRows), [allRows]);
  const visiblePackages = useMemo(
    () => filterPackagesByStage(packages, stageFilter),
    [packages, stageFilter],
  );
  const timeline = useMemo(
    () => buildProjectActivity(project, projectQuotes, vendorMap, reviews.activity, userNamesByEmail),
    [project, projectQuotes, vendorMap, reviews.activity, userNamesByEmail],
  );

  if (project.archivedAt && historyQuotes === null) {
    return historyError ? (
      <StatePanel tone="error" message={historyError} actionLabel="Coba Lagi" onAction={load} />
    ) : (
      <StatePanel message="Memuat detail proyek arsip..." />
    );
  }

  const vendorName = (row: QuoteRow) => row.vendor?.name ?? 'vendor ini';
  const findPackage = (row: QuoteRow) =>
    packages.find((pkg) => pkg.categoryId === row.quote.categoryId);

  const handlers: QuoteRowHandlers = {
    onViewVendor: (row) => setDetailQuoteId(row.quote.id),
    onEdit: (row) => quoteForm.show(row.quote),
    onReview: (row) => reviewDialog.show(row),
    onDelete: (row) =>
      confirm(
        confirmRequests.deleteQuote(vendorName(row), project.name, () =>
          actions.deleteQuote(row.quote.id),
        ),
      ),
    onArchive: (row) =>
      confirm(confirmRequests.archiveQuote(vendorName(row), () => actions.archiveQuote(row.quote.id))),
    onRestore: (row) =>
      confirm(confirmRequests.restoreQuote(vendorName(row), () => actions.restoreQuote(row.quote.id))),
    onApprove: (row) => {
      const pkg = findPackage(row);
      const previous =
        pkg?.approvedRow && pkg.approvedRow.quote.id !== row.quote.id
          ? vendorName(pkg.approvedRow)
          : null;
      confirm(
        confirmRequests.approveQuote(vendorName(row), pkg?.categoryName ?? '', previous, () =>
          actions.approveQuote(row.quote.id),
        ),
      );
    },
    onCancelApproval: (row) => {
      const pkg = findPackage(row);
      confirm(
        confirmRequests.cancelApproval(pkg?.categoryName ?? '', () =>
          actions.cancelApproval(
            project.id,
            row.quote.categoryId,
            pkg?.rows.map((item) => item.quote.id) ?? [row.quote.id],
          ),
        ),
      );
    },
  };

  const archivePackage = (pkg: ProjectPackage) =>
    confirm(
      confirmRequests.archivePackage(pkg.categoryName, project.name, () =>
        actions.archivePackage(project.id, pkg.categoryId),
      ),
    );

  const handleReviewSubmit = async (values: ReviewFormValues) => {
    const row = reviewDialog.item;
    if (!row) return;
    await actions.submitReview(row, values);
  };

  const approvedCount = packages.filter((pkg) => pkg.approvedRow).length;
  const sheetUrl = sanitizeExternalUrl(project.comparisonSheetUrl);
  const summaryItems = [
    {
      label: 'Status',
      value: (
        <AckStatusBadge
          status={getAckStatus(approvedCount, packages.length, isFinished)}
        />
      ),
    },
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

  const detailRow = allRows.find((row) => row.quote.id === detailQuoteId) ?? null;
  const detailPackageName =
    packages.find((pkg) => pkg.categoryId === detailRow?.quote.categoryId)?.categoryName ?? '';
  const detailVendorCategory =
    categories.find((category) => category.id === detailRow?.vendor?.categoryId)?.name ??
    'Tanpa Kategori';

  const archiveProject = () =>
    confirm(confirmRequests.archiveProject(project.name, () => actions.archiveProject(project.id)));
  const restoreProject = () =>
    confirm(confirmRequests.restoreProject(project.name, () => actions.restoreProject(project.id)));
  const finishProject = () =>
    confirm(confirmRequests.finishProject(project.name, () => actions.finishProject(project.id)));
  const reopenProject = () =>
    confirm(confirmRequests.reopenProject(project.name, () => actions.reopenProject(project.id)));
  const canFinish = packages.length > 0 && approvedCount === packages.length;

  let headerAction;
  if (isRequester && project.archivedAt) {
    headerAction = <RestoreHeaderButton onClick={restoreProject} />;
  } else if (isRequester && isFinished) {
    headerAction = (
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={reopenProject}
          className="h-11 gap-2 bg-card px-6"
        >
          <Undo2 className="size-4" />
          Aktifkan Kembali
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={archiveProject}
          className="h-11 gap-2 bg-card px-6"
        >
          <Archive className="size-4" />
          Arsipkan
        </Button>
      </div>
    );
  } else if (isRequester) {
    headerAction = (
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={finishProject}
          disabled={!canFinish}
          className="h-11 gap-2 bg-card px-6"
        >
          <CheckCircle2 className="size-4" />
          Selesaikan Proyek
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => projectForm.show(project)}
          className="h-11 gap-2 bg-card px-6"
        >
          <Pencil className="size-4" />
          Edit Proyek
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={archiveProject}
          className="h-11 gap-2 bg-card px-6"
        >
          <Archive className="size-4" />
          Arsipkan
        </Button>
        <Button
          type="button"
          onClick={() => {
            setQuoteDefaultCategoryId(undefined);
            quoteForm.show();
          }}
          className="h-11 gap-2 px-6"
        >
          <Plus className="size-4" />
          Penawaran
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(project.archivedAt || project.finishedAt) && (
        <ArchiveBanner
          subject="Proyek"
          archivedAt={project.archivedAt}
          archivedBy={project.archivedBy}
          finishedAt={project.finishedAt}
          finishedBy={project.finishedBy}
          userNamesByEmail={userNamesByEmail}
        />
      )}

      <PageHeader
        eyebrow="DETAIL PROYEK"
        title={project.name}
        badge={
          project.archivedAt
            ? (
              <StatusBadge tone={isFinished ? 'finished' : 'archived'}>
                {isFinished ? 'Selesai & Diarsipkan' : 'Arsip'}
              </StatusBadge>
            )
            : isFinished
              ? <StatusBadge tone="finished">Selesai</StatusBadge>
              : undefined
        }
        description={`Diajukan oleh ${formatActor(project.createdBy, userNamesByEmail)}`}
        action={headerAction}
      />

      <SummaryCard title="Ringkasan proyek" items={summaryItems} />
      <ActivityTimeline key={project.id} title="Riwayat proyek" events={timeline} />

      <QuoteStageCards
        counts={counts}
        active={stageFilter}
        onToggle={(stage) => setStageFilter((current) => (current === stage ? null : stage))}
      />

      <div className="min-w-0">
        <div className="space-y-4">
          {visiblePackages.length === 0 ? (
            <StatePanel
              message={
                stageFilter
                  ? 'Tidak ada penawaran dengan status ini.'
                  : 'Belum ada penawaran pada proyek ini.'
              }
            />
          ) : (
            visiblePackages.map((pkg) => (
              <ProjectPackageCard
                key={pkg.key}
                pkg={pkg}
                role={role}
                readOnly={readOnly}
                handlers={handlers}
                onAddQuote={() => {
                  setQuoteDefaultCategoryId(pkg.categoryId);
                  quoteForm.show();
                }}
                onArchive={() => archivePackage(pkg)}
              />
            ))
          )}
        </div>
      </div>

      {isRequester && !readOnly && (
        <>
          <ProjectFormDialog
            open={projectForm.open}
            onOpenChange={projectForm.setOpen}
            project={projectForm.item}
            existingProjects={activeProjects}
            onSubmit={actions.saveProject}
          />
          <QuoteFormDialog
            open={quoteForm.open}
            onOpenChange={quoteForm.setOpen}
            quote={quoteForm.item}
            project={project}
            defaultCategoryId={quoteDefaultCategoryId}
            vendors={vendors}
            categories={categories}
            onCreateVendor={actions.createVendor}
            onCreateCategory={actions.createCategory}
            onSubmit={actions.saveQuote}
          />
        </>
      )}

      {role === 'approver' && !readOnly && (
        <ReviewDialog
          open={reviewDialog.open}
          onOpenChange={reviewDialog.setOpen}
          vendorName={reviewDialog.item?.vendor?.name ?? 'Vendor'}
          onSubmit={handleReviewSubmit}
        />
      )}

      <VendorQuoteDialog
        row={detailRow}
        open={detailQuoteId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailQuoteId(null);
        }}
        packageName={detailPackageName}
        projectName={project.name}
        vendorCategoryName={detailVendorCategory}
        state={detailRow ? reviews.quotes[detailRow.quote.id] : undefined}
        userNamesByEmail={userNamesByEmail}
        events={
          detailRow
            ? buildQuoteActivity(detailRow.quote, vendorMap, reviews.activity, userNamesByEmail)
            : []
        }
      />

      {confirmElement}
    </div>
  );
}
