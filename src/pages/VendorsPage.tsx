import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataCard } from '@/components/shared/DataCard';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { TablePagination } from '@/components/shared/TablePagination';
import { Button } from '@/components/ui/button';
import { VendorFormDialog } from '@/components/vendors/VendorFormDialog';
import { VendorsTable } from '@/components/vendors/VendorsTable';
import { ALL_FILTER_VALUE, type FilterOption } from '@/config/filters';
import { OFFER_FILTER_OPTIONS } from '@/config/vendors';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { usePagination } from '@/hooks/usePagination';
import { getErrorMessage } from '@/lib/errors';
import { buildVendorListItems, filterVendorItems } from '@/lib/vendors';
import type {
  Category,
  Project,
  Quote,
  ToastMessage,
  UserRole,
  Vendor,
  VendorHistorySummary,
} from '@/types/procurement';
import type { OfferFilter, VendorFormValues } from '@/types/vendor';

interface VendorsPageProps {
  role: UserRole;
  vendors: Vendor[];
  categories: Category[];
  projects: Project[];
  quotes: Quote[];
  vendorHistorySummaries?: VendorHistorySummary[];
  onSave: (values: VendorFormValues) => Promise<void>;
  onDelete: (vendorId: string) => Promise<void>;
  onCreateCategory: (name: string) => Promise<Category>;
  onView: (vendorId: string) => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function VendorsPage({
  role,
  vendors,
  categories,
  projects,
  quotes,
  vendorHistorySummaries,
  onSave,
  onDelete,
  onCreateCategory,
  onView,
  onNotify,
}: VendorsPageProps) {
  const canManage = role === 'requester';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(ALL_FILTER_VALUE);
  const [offerFilter, setOfferFilter] = useState<OfferFilter>(ALL_FILTER_VALUE);
  const formDialog = useDialogState<Vendor>();
  const deleteDialog = useDialogState<Vendor>();
  const deleting = useAsyncAction();

  const items = useMemo(
    () =>
      buildVendorListItems({
        vendors,
        categories,
        projects,
        quotes,
        summaries: vendorHistorySummaries,
      }),
    [vendors, categories, projects, quotes, vendorHistorySummaries],
  );

  const filteredItems = useMemo(
    () => filterVendorItems(items, { query: search, categoryId: categoryFilter, offer: offerFilter }),
    [items, search, categoryFilter, offerFilter],
  );

  const pagination = usePagination(filteredItems);

  const categoryOptions = useMemo<FilterOption[]>(
    () => [
      { value: ALL_FILTER_VALUE, label: 'Semua kategori' },
      ...categories.map((category) => ({ value: category.id, label: category.name })),
    ],
    [categories],
  );

  const hasActiveFilter =
    Boolean(search.trim()) ||
    categoryFilter !== ALL_FILTER_VALUE ||
    offerFilter !== ALL_FILTER_VALUE;

  const emptyMessage = hasActiveFilter
    ? 'Tidak ada vendor yang cocok.'
    : 'Belum ada vendor terdaftar.';

  const handleFilterChange =
    <T,>(setter: Dispatch<SetStateAction<T>>) =>
    (value: T) => {
      setter(value);
      pagination.goToPage(1);
    };

  const handleDelete = async () => {
    const target = deleteDialog.item;
    if (!target) return;
    try {
      await deleting.run(() => onDelete(target.id));
      deleteDialog.setOpen(false);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Gagal menghapus vendor.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PENGADAAN"
        title="Vendor"
        description="Kelola data rekanan vendor beserta kategori pekerjaan dan kontak PIC."
        action={
          canManage ? (
            <Button type="button" onClick={() => formDialog.show()} className="h-11 gap-2 px-8">
              <Plus className="size-4" />
              Vendor
            </Button>
          ) : undefined
        }
      />

      <DataCard title="Daftar vendor">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem]">
          <SearchInput
            value={search}
            onChange={handleFilterChange(setSearch)}
            placeholder="Cari vendor atau kontak..."
          />
          <FilterSelect
            label="Kategori"
            value={categoryFilter}
            options={categoryOptions}
            onChange={handleFilterChange(setCategoryFilter)}
            searchable
          />
          <FilterSelect
            label="Penawaran"
            value={offerFilter}
            options={OFFER_FILTER_OPTIONS}
            onChange={handleFilterChange(setOfferFilter)}
            matchTriggerWidth
          />
        </div>

        <div className="overflow-hidden rounded-lg border">
          <VendorsTable
            items={pagination.pageItems}
            emptyMessage={emptyMessage}
            canManage={canManage}
            onView={(vendor) => onView(vendor.id)}
            onEdit={formDialog.show}
            onDelete={deleteDialog.show}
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

      {canManage && deleteDialog.item && (
        <ConfirmDialog
          open={deleteDialog.open}
          onOpenChange={deleteDialog.setOpen}
          title="Hapus Vendor"
          description={`Data vendor "${deleteDialog.item.name}" akan dihapus permanen.`}
          confirmLabel="Hapus Vendor"
          onConfirm={() => void handleDelete()}
          submitting={deleting.pending}
        />
      )}
    </div>
  );
}