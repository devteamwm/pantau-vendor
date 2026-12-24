import { useMemo } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { CategoryFormDialog } from '@/components/categories/CategoryFormDialog';
import { CategoryInfoCard } from '@/components/categories/CategoryInfoCard';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataCard } from '@/components/shared/DataCard';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { SearchInput } from '@/components/shared/SearchInput';
import { StatCard } from '@/components/shared/StatCard';
import { Button } from '@/components/ui/button';
import { VendorsTable } from '@/components/vendors/VendorsTable';
import { CATEGORY_STAT_CARDS, INITIAL_CATEGORY_VENDOR_FILTERS } from '@/config/categories';
import { ALL_FILTER_VALUE } from '@/config/filters';
import { OFFER_FILTER_OPTIONS } from '@/config/vendors';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { useFilteredPagination } from '@/hooks/useFilteredPagination';
import { isDuplicateCategoryName } from '@/lib/categories';
import { buildCategoryStats } from '@/lib/categoryStats';
import { getErrorMessage } from '@/lib/errors';
import { buildVendorListItems, filterVendorItems } from '@/lib/vendors';
import type {
  Category,
  CategorySummary,
  Project,
  Quote,
  ToastMessage,
  UserRole,
  Vendor,
  VendorHistorySummary,
} from '@/types/procurement';

interface CategoryDetailPageProps {
  role: UserRole;
  category: Category;
  categories: Category[];
  vendors: Vendor[];
  projects: Project[];
  quotes: Quote[];
  vendorHistorySummaries?: VendorHistorySummary[];
  onUpdate: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenVendor: (vendorId: string) => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function CategoryDetailPage({
  role,
  category,
  categories,
  vendors,
  projects,
  quotes,
  vendorHistorySummaries,
  onUpdate,
  onDelete,
  onOpenVendor,
  onNotify,
}: CategoryDetailPageProps) {
  const canManage = role === 'requester';
  const formDialog = useDialogState<CategorySummary>();
  const deleteDialog = useDialogState<Category>();
  const deleting = useAsyncAction();

  const items = useMemo(
    () =>
      buildVendorListItems({
        vendors: vendors.filter((vendor) => vendor.categoryId === category.id),
        categories,
        projects,
        quotes,
        summaries: vendorHistorySummaries,
      }),
    [vendors, category.id, categories, projects, quotes, vendorHistorySummaries],
  );
  const stats = useMemo(() => buildCategoryStats(items), [items]);

  const { filters, pagination, setFilter } = useFilteredPagination(
    items,
    INITIAL_CATEGORY_VENDOR_FILTERS,
    filterVendorItems,
  );

  const summary: CategorySummary = { ...category, vendorCount: stats.vendors };
  const hasActiveFilter = Boolean(filters.query.trim()) || filters.offer !== ALL_FILTER_VALUE;
  const emptyMessage = hasActiveFilter
    ? 'Tidak ada vendor yang cocok.'
    : 'Belum ada vendor di kategori ini.';

  const handleSubmit = async (name: string) => {
    if (isDuplicateCategoryName(categories, name, category.id)) {
      throw new Error('Nama kategori sudah digunakan.');
    }
    await onUpdate(category.id, name);
  };

  const handleDelete = async () => {
    try {
      await deleting.run(() => onDelete(category.id));
      deleteDialog.setOpen(false);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Gagal menghapus kategori.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DETAIL KATEGORI VENDOR"
        title={category.name}
        description={
          stats.vendors > 0
            ? `Dipakai oleh ${stats.vendors} vendor.`
            : 'Belum dipakai oleh vendor mana pun.'
        }
        action={
          canManage ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => formDialog.show(summary)}
                className="h-11 gap-2 bg-card px-6"
              >
                <Pencil className="size-4" />
                Edit
              </Button>
              {stats.vendors === 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => deleteDialog.show(category)}
                  className="h-11 gap-2 bg-card px-6"
                >
                  <Trash2 className="size-4" />
                  Hapus
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORY_STAT_CARDS.map((card) => (
          <StatCard
            key={card.key}
            title={card.title}
            value={stats[card.key]}
            caption={card.caption}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <CategoryInfoCard category={category} vendorCount={stats.vendors} />

        <div className="lg:col-span-3">
          <DataCard
            title="Vendor di kategori ini"
            description="Daftar vendor yang memakai kategori ini beserta status penawarannya."
          >
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem]">
              <SearchInput
                value={filters.query}
                onChange={(value) => setFilter('query', value)}
                placeholder="Cari vendor atau kontak..."
              />
              <FilterSelect
                label="Penawaran"
                value={filters.offer}
                options={OFFER_FILTER_OPTIONS}
                onChange={(value) => setFilter('offer', value)}
              />
            </div>

            <PaginatedTable pagination={pagination} className="rounded-lg border">
              <VendorsTable
                items={pagination.pageItems}
                emptyMessage={emptyMessage}
                canManage={false}
                showCategory={false}
                onView={(vendor) => onOpenVendor(vendor.id)}
              />
            </PaginatedTable>
          </DataCard>
        </div>
      </div>

      {canManage && (
        <CategoryFormDialog
          open={formDialog.open}
          onOpenChange={formDialog.setOpen}
          category={formDialog.item}
          onSubmit={handleSubmit}
        />
      )}

      {canManage && deleteDialog.item && (
        <ConfirmDialog
          open={deleteDialog.open}
          onOpenChange={deleteDialog.setOpen}
          title="Hapus Kategori Vendor"
          description={`Kategori "${deleteDialog.item.name}" akan dihapus permanen dari daftar.`}
          confirmLabel="Hapus Kategori"
          onConfirm={() => void handleDelete()}
          submitting={deleting.pending}
        />
      )}
    </div>
  );
}