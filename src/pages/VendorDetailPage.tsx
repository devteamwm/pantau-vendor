import { useEffect, useMemo, useState } from 'react';
import { Pencil } from 'lucide-react';
import { DataCard } from '@/components/shared/DataCard';
import { PageHeader } from '@/components/shared/PageHeader';
import { PillTabs } from '@/components/shared/PillTabs';
import { StatCard } from '@/components/shared/StatCard';
import { TablePagination } from '@/components/shared/TablePagination';
import { Button } from '@/components/ui/button';
import { VendorCommentsCard } from '@/components/vendors/VendorCommentsCard';
import { VendorFormDialog } from '@/components/vendors/VendorFormDialog';
import { VendorInfoCard } from '@/components/vendors/VendorInfoCard';
import { VendorQuotesTable } from '@/components/vendors/VendorQuotesTable';
import { VENDOR_QUOTE_TABS, VENDOR_STAT_CARDS } from '@/config/vendors';
import { useDialogState } from '@/hooks/useDialogState';
import { usePagination } from '@/hooks/usePagination';
import { useVendorComments } from '@/hooks/useVendorComments';
import {
  buildVendorQuoteRows,
  countQuoteRows,
  filterQuoteRows,
  mergeVendorQuotes,
} from '@/lib/vendors';
import type {
  Category,
  Project,
  Quote,
  ToastMessage,
  UserRole,
  Vendor,
} from '@/types/procurement';
import type { VendorFormValues, VendorQuoteTab } from '@/types/vendor';

interface VendorDetailPageProps {
  role: UserRole;
  currentUserEmail: string;
  userNamesByEmail: Record<string, string>;
  vendor: Vendor;
  categories: Category[];
  projects: Project[];
  quotes: Quote[];
  historyQuotes: Quote[] | null;
  historyLoading: boolean;
  historyError: string | null;
  onLoadHistory: () => void;
  onSave: (values: VendorFormValues) => Promise<void>;
  onCreateCategory: (name: string) => Promise<Category>;
  onOpenProject: (projectId: string) => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function VendorDetailPage({
  role,
  currentUserEmail,
  userNamesByEmail,
  vendor,
  categories,
  projects,
  quotes,
  historyQuotes,
  historyLoading,
  historyError,
  onLoadHistory,
  onSave,
  onCreateCategory,
  onOpenProject,
  onNotify,
}: VendorDetailPageProps) {
  const canManage = role === 'requester';
  const [tab, setTab] = useState<VendorQuoteTab>('all');
  const formDialog = useDialogState<Vendor>();
  const comments = useVendorComments(vendor.id, currentUserEmail);

  useEffect(() => {
    if (!historyQuotes && !historyLoading && !historyError) onLoadHistory();
  }, [historyQuotes, historyLoading, historyError, onLoadHistory]);

  const ready = historyQuotes !== null;

  const rows = useMemo(
    () =>
      buildVendorQuoteRows(
        mergeVendorQuotes(vendor.id, quotes, historyQuotes),
        projects,
        categories,
      ),
    [vendor.id, quotes, historyQuotes, projects, categories],
  );

  const counts = useMemo(() => countQuoteRows(rows), [rows]);
  const tabRows = useMemo(() => filterQuoteRows(rows, tab), [rows, tab]);
  const pagination = usePagination(tabRows);

  const categoryName =
    categories.find((category) => category.id === vendor.categoryId)?.name ?? 'Tanpa Kategori';

  const emptyMessage = historyLoading
    ? 'Memuat riwayat penawaran...'
    : tab === 'all'
      ? 'Vendor ini belum memiliki penawaran.'
      : 'Tidak ada penawaran pada tab ini.';

  const tabs = VENDOR_QUOTE_TABS.map((item) => ({
    ...item,
    count: ready ? counts[item.key] : undefined,
  }));

  const handleTabChange = (value: VendorQuoteTab) => {
    setTab(value);
    pagination.goToPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DETAIL VENDOR"
        title={vendor.name}
        description={vendor.description || 'Belum ada deskripsi vendor.'}
        action={
          canManage ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => formDialog.show(vendor)}
              className="h-11 gap-2 bg-card px-8"
            >
              <Pencil className="size-4" />
              Edit
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VENDOR_STAT_CARDS.map((card) => (
          <StatCard
            key={card.key}
            title={card.title}
            value={ready ? counts[card.key] : '—'}
            caption={card.caption}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <VendorInfoCard vendor={vendor} categoryName={categoryName} />

        <div className="lg:col-span-3">
          <DataCard
            title="Riwayat penawaran"
            description="Semua penawaran di semua proyek, termasuk proyek yang sudah diarsipkan."
          >
            <PillTabs tabs={tabs} value={tab} onChange={handleTabChange} />

            {historyError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 px-4 py-3 text-sm text-destructive"
              >
                <span>{historyError}</span>
                <Button type="button" variant="outline" size="sm" onClick={onLoadHistory}>
                  Coba Lagi
                </Button>
              </div>
            )}

            <div className="overflow-hidden rounded-lg border">
              <VendorQuotesTable
                rows={pagination.pageItems}
                emptyMessage={emptyMessage}
                onOpenProject={onOpenProject}
              />
              <TablePagination
                shownCount={pagination.pageItems.length}
                page={pagination.page}
                totalPages={pagination.totalPages}
                pageSize={pagination.pageSize}
                onPageChange={pagination.goToPage}
                onPageSizeChange={pagination.setPageSize}
              />
            </div>
          </DataCard>
        </div>
      </div>

      <VendorCommentsCard
        role={role}
        currentUserEmail={currentUserEmail}
        userNamesByEmail={userNamesByEmail}
        comments={comments.comments}
        loading={comments.loading}
        error={comments.error}
        onRetry={comments.reload}
        onAdd={comments.add}
        onRemove={comments.remove}
        onNotify={onNotify}
      />

      {canManage && (
        <VendorFormDialog
          open={formDialog.open}
          onOpenChange={formDialog.setOpen}
          vendor={formDialog.item}
          categories={categories}
          onSubmit={onSave}
          onCreateCategory={onCreateCategory}
        />
      )}
    </div>
  );
}