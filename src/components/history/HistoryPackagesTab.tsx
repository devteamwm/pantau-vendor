import { useMemo } from 'react';
import { DataCard } from '@/components/shared/DataCard';
import { DatePickerField } from '@/components/shared/DatePickerField';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { SearchInput } from '@/components/shared/SearchInput';
import {
  HISTORY_FILTERED_EMPTY_MESSAGE,
  INITIAL_PACKAGE_FILTERS,
} from '@/config/history';
import { useFilteredPagination } from '@/hooks/useFilteredPagination';
import {
  buildProjectFilterOptions,
  filterHistoryPackages,
  hasActiveHistoryFilters,
} from '@/lib/history';
import type { HistoryPackage } from '@/types/history';
import { HistoryPackagesTable } from './HistoryPackagesTable';

interface HistoryPackagesTabProps {
  items: HistoryPackage[];
  userNamesByEmail: Record<string, string>;
  canRestore: boolean;
  onView: (item: HistoryPackage) => void;
  onRestore: (item: HistoryPackage) => void;
}

export function HistoryPackagesTab({
  items,
  userNamesByEmail,
  canRestore,
  onView,
  onRestore,
}: HistoryPackagesTabProps) {
  const { filters, pagination, setFilter } = useFilteredPagination(
    items,
    INITIAL_PACKAGE_FILTERS,
    filterHistoryPackages,
  );

  const projectOptions = useMemo(() => buildProjectFilterOptions(items), [items]);

  const emptyMessage = hasActiveHistoryFilters(filters)
    ? HISTORY_FILTERED_EMPTY_MESSAGE
    : 'Belum ada kategori yang diarsipkan.';

  return (
    <DataCard title="Kategori diarsipkan">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <SearchInput
          value={filters.query}
          onChange={(value) => setFilter('query', value)}
          placeholder="Cari kategori..."
        />
        <FilterSelect
          label="Proyek"
          value={filters.projectId}
          options={projectOptions}
          onChange={(value) => setFilter('projectId', value)}
          searchable
        />
        <DatePickerField value={filters.date} onChange={(value) => setFilter('date', value)} />
      </div>

      <PaginatedTable pagination={pagination} className="rounded-lg border">
        <HistoryPackagesTable
          items={pagination.pageItems}
          userNamesByEmail={userNamesByEmail}
          emptyMessage={emptyMessage}
          canRestore={canRestore}
          onView={onView}
          onRestore={onRestore}
        />
      </PaginatedTable>
    </DataCard>
  );
}