import type {
  HistoryFilters,
  HistoryPackageFilters,
  HistoryStatusFilter,
  HistoryView,
} from '@/types/history';
import { ALL_FILTER_VALUE, type FilterOption } from './filters';

export const HISTORY_DESCRIPTION =
  'Proyek dan paket yang diarsipkan. Proyek dipulihkan oleh Requester, paket dipulihkan oleh Approver.';

export const HISTORY_FILTERED_EMPTY_MESSAGE = 'Tidak ada data yang cocok dengan filter.';

export const HISTORY_VIEW_TABS: { key: HistoryView; label: string }[] = [
  { key: 'projects', label: 'Proyek' },
  { key: 'packages', label: 'Paket' },
];

export const HISTORY_STATUS_OPTIONS: FilterOption<HistoryStatusFilter>[] = [
  { value: ALL_FILTER_VALUE, label: 'Semua status' },
  { value: 'approved', label: 'Sudah ACC' },
  { value: 'pending', label: 'Belum ACC' },
];

export const INITIAL_HISTORY_FILTERS: HistoryFilters = {
  query: '',
  status: ALL_FILTER_VALUE,
  date: undefined,
};

export const INITIAL_PACKAGE_FILTERS: HistoryPackageFilters = {
  ...INITIAL_HISTORY_FILTERS,
  projectId: ALL_FILTER_VALUE,
};