import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CategoriesTable } from '@/components/categories/CategoriesTable';
import { CategoryFormDialog } from '@/components/categories/CategoryFormDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataCard } from '@/components/shared/DataCard';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { TablePagination } from '@/components/shared/TablePagination';
import { Button } from '@/components/ui/button';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { usePagination } from '@/hooks/usePagination';
import { isDuplicateCategoryName, withVendorCounts } from '@/lib/categories';
import { getErrorMessage } from '@/lib/errors';
import type {
  Category,
  CategorySummary,
  ToastMessage,
  UserRole,
  Vendor,
} from '@/types/procurement';

interface CategoriesPageProps {
  role: UserRole;
  categories: Category[];
  vendors: Vendor[];
  onAdd: (name: string) => Promise<void>;
  onUpdate: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onView: (categoryId: string) => void;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function CategoriesPage({
  role,
  categories,
  vendors,
  onAdd,
  onUpdate,
  onDelete,
  onView,
  onNotify,
}: CategoriesPageProps) {
  const canManage = role === 'requester';
  const [search, setSearch] = useState('');
  const formDialog = useDialogState<CategorySummary>();
  const deleteDialog = useDialogState<CategorySummary>();
  const deleting = useAsyncAction();

  const summaries = useMemo(() => withVendorCounts(categories, vendors), [categories, vendors]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return summaries;
    return summaries.filter((category) => category.name.toLowerCase().includes(query));
  }, [summaries, search]);

  const pagination = usePagination(filteredCategories);

  const emptyMessage = search.trim()
    ? 'Tidak ada kategori yang cocok.'
    : 'Belum ada kategori vendor.';

  const handleSearchChange = (value: string) => {
    setSearch(value);
    pagination.goToPage(1);
  };

  const handleSubmit = async (name: string) => {
    const editing = formDialog.item;
    if (isDuplicateCategoryName(categories, name, editing?.id)) {
      throw new Error('Nama kategori sudah digunakan.');
    }
    if (editing) {
      await onUpdate(editing.id, name);
      return;
    }
    await onAdd(name);
  };

  const handleDelete = async () => {
    const target = deleteDialog.item;
    if (!target) return;
    try {
      await deleting.run(() => onDelete(target.id));
      deleteDialog.setOpen(false);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Gagal menghapus kategori.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PENGADAAN"
        title="Kategori Vendor"
        description="Kelola kelompok bidang pekerjaan vendor untuk pengadaan klinik."
        action={
          canManage ? (
            <Button type="button" onClick={() => formDialog.show()} className="h-11 gap-2 px-8">
              <Plus className="size-4" />
              Kategori
            </Button>
          ) : undefined
        }
      />

      <DataCard title="Daftar kategori">
        <SearchInput
          value={search}
          onChange={handleSearchChange}
          placeholder="Cari nama kategori..."
        />
        <div className="overflow-hidden rounded-lg border">
          <CategoriesTable
            categories={pagination.pageItems}
            emptyMessage={emptyMessage}
            canManage={canManage}
            onView={(category) => onView(category.id)}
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