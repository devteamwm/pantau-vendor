import { DataCard } from '@/components/shared/DataCard';
import { DatePickerField } from '@/components/shared/DatePickerField';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { PaginatedTable } from '@/components/shared/PaginatedTable';
import { SearchInput } from '@/components/shared/SearchInput';
import {
  HISTORY_FILTERED_EMPTY_MESSAGE,
  HISTORY_PROJECT_STATUS_OPTIONS,
  INITIAL_HISTORY_FILTERS,
} from '@/config/history';
import { useFilteredPagination } from '@/hooks/useFilteredPagination';
import { filterHistoryProjects, hasActiveHistoryFilters } from '@/lib/history';
import type { HistoryProject } from '@/types/history';
import { HistoryProjectsTable } from './HistoryProjectsTable';

interface HistoryProjectsTabProps {
  items: HistoryProject[];
  userNamesByEmail: Record<string, string>;
  canRestore: boolean;
  onView: (item: HistoryProject) => void;
  onRestore: (item: HistoryProject) => void;
}

export function HistoryProjectsTab({
  items,
  userNamesByEmail,
  canRestore,
  onView,
  onRestore,
}: HistoryProjectsTabProps) {
  const { filters, pagination, setFilter } = useFilteredPagination(
    items,
    INITIAL_HISTORY_FILTERS,
    filterHistoryProjects,
  );

  const emptyMessage = hasActiveHistoryFilters(filters)
    ? HISTORY_FILTERED_EMPTY_MESSAGE
    : 'Belum ada proyek yang diarsipkan.';

  return (
    <DataCard title="Proyek diarsipkan">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <SearchInput
          value={filters.query}
          onChange={(value) => setFilter('query', value)}
          placeholder="Cari proyek..."
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          options={HISTORY_PROJECT_STATUS_OPTIONS}
          onChange={(value) => setFilter('status', value)}
        />
        <DatePickerField value={filters.date} onChange={(value) => setFilter('date', value)} />
      </div>

      <PaginatedTable pagination={pagination} className="rounded-lg border">
        <HistoryProjectsTable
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