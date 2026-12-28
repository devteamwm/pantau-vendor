import { useEffect, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog';
import { ProjectsTable } from '@/components/projects/ProjectsTable';
import { DataCard } from '@/components/shared/DataCard';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { SearchInput } from '@/components/shared/SearchInput';
import { StatCard } from '@/components/shared/StatCard';
import { Button } from '@/components/ui/button';
import { ALL_FILTER_VALUE, type FilterOption } from '@/config/filters';
import {
  INITIAL_PROJECT_FILTERS,
  PROJECT_STATUS_OPTIONS,
  PROJECTS_DESCRIPTION,
} from '@/config/projects';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useDialogState } from '@/hooks/useDialogState';
import { useFilteredPagination } from '@/hooks/useFilteredPagination';
import { confirmRequests } from '@/lib/confirmRequests';
import { mergeQuotes } from '@/lib/quotes';
import { buildProjectListItems, buildProjectsOverview, filterProjectItems } from '@/lib/projects';
import type {
  Category,
  Project,
  Quote,
  ToastMessage,
  UserRole,
  Vendor,
} from '@/types/procurement';
import type { HistorySource, ProjectFormValues } from '@/types/project';

interface ProjectsPageProps {
  role: UserRole;
  projects: Project[];
  quotes: Quote[];
  vendors: Vendor[];
  categories: Category[];
  history: HistorySource;
  onView: (projectId: string) => void;
  onSaveProject: (values: ProjectFormValues) => Promise<void>;
  onArchiveProject: (projectId: string) => Promise<void>;
  onRestoreProject: (projectId: string) => Promise<void>;
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

export function ProjectsPage({
  role,
  projects,
  quotes,
  vendors,
  categories,
  history,
  onView,
  onSaveProject,
  onArchiveProject,
  onRestoreProject,
  onNotify,
}: ProjectsPageProps) {
  const isRequester = role === 'requester';
  const { quotes: historyQuotes, loading: historyLoading, error: historyError, load } = history;
  const hasArchived = projects.some((project) => project.archivedAt);
  const formDialog = useDialogState<Project>();
  const { confirm, element: confirmElement } = useConfirmDialog((message) =>
    onNotify(message, 'error'),
  );

  useEffect(() => {
    if (hasArchived && !historyQuotes && !historyLoading && !historyError) load();
  }, [hasArchived, historyQuotes, historyLoading, historyError, load]);

  const items = useMemo(
    () => buildProjectListItems(projects, mergeQuotes(historyQuotes, quotes), historyQuotes !== null),
    [projects, quotes, historyQuotes],
  );
  const overview = useMemo(
    () => buildProjectsOverview(vendors, projects, quotes),
    [vendors, projects, quotes],
  );

  const { filters, pagination, setFilter } = useFilteredPagination(
    items,
    INITIAL_PROJECT_FILTERS,
    filterProjectItems,
  );

  const categoryOptions = useMemo<FilterOption[]>(
    () => [
      { value: ALL_FILTER_VALUE, label: 'Semua kategori' },
      ...categories.map((category) => ({ value: category.id, label: category.name })),
    ],
    [categories],
  );
  const vendorOptions = useMemo<FilterOption[]>(
    () => [
      { value: ALL_FILTER_VALUE, label: 'Semua vendor' },
      ...vendors.map((vendor) => ({ value: vendor.id, label: vendor.name })),
    ],
    [vendors],
  );

  const hasActiveFilter =
    Boolean(filters.query.trim()) ||
    filters.status !== ALL_FILTER_VALUE ||
    filters.categoryId !== ALL_FILTER_VALUE ||
    filters.vendorId !== ALL_FILTER_VALUE;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PENGADAAN"
        title="Proyek"
        description={PROJECTS_DESCRIPTION}
        action={
          isRequester ? (
            <Button type="button" onClick={() => formDialog.show()} className="h-11 gap-2 px-8">
              <Plus className="size-4" />
              Proyek
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Vendor Terdaftar"
          value={overview.vendorCount}
          caption={`dalam ${overview.categoryCount} kategori`}
        />
        <StatCard
          title="Menunggu Penawaran"
          value={overview.waitingPackageCount}
          caption={`${overview.waitingVendorCount} vendor belum mengirim harga`}
        />
        <StatCard
          title="Siap Ditinjau (Approval)"
          value={overview.readyPackageCount}
          caption={`${overview.readyQuoteCount} penawaran siap dinilai`}
        />
      </div>

      <DataCard title="Daftar proyek">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem_11rem]">
          <SearchInput
            value={filters.query}
            onChange={(value) => setFilter('query', value)}
            placeholder="Cari nama proyek..."
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            options={PROJECT_STATUS_OPTIONS}
            onChange={(value) => setFilter('status', value)}
          />
          <FilterSelect
            label="Kategori"
            value={filters.categoryId}
            options={categoryOptions}
            onChange={(value) => setFilter('categoryId', value)}
            searchable
          />
          <FilterSelect
            label="Vendor"
            searchable
            value={filters.vendorId}
            options={vendorOptions}
            onChange={(value) => setFilter('vendorId', value)}
            searchable
          />
        </div>

        <PaginatedTable pagination={pagination} className="rounded-lg border">
          <ProjectsTable
            items={pagination.pageItems}
            emptyMessage={hasActiveFilter ? 'Tidak ada proyek yang cocok.' : 'Belum ada proyek.'}
            canManage={isRequester}
            onView={(item) => onView(item.project.id)}
            onEdit={(item) => formDialog.show(item.project)}
            onArchive={(item) =>
              confirm(
                confirmRequests.archiveProject(item.project.name, () =>
                  onArchiveProject(item.project.id),
                ),
              )
            }
            onRestore={(item) =>
              confirm(
                confirmRequests.restoreProject(item.project.name, () =>
                  onRestoreProject(item.project.id),
                ),
              )
            }
          />
        </PaginatedTable>
      </DataCard>

      {isRequester && (
        <ProjectFormDialog
          open={formDialog.open}
          onOpenChange={formDialog.setOpen}
          project={formDialog.item}
          existingProjects={projects}
          onSubmit={onSaveProject}
        />
      )}
      {confirmElement}
    </div>
  );
}