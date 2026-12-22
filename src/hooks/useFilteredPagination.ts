import { useCallback, useMemo, useState } from 'react';
import { usePagination } from '@/hooks/usePagination';

export function useFilteredPagination<T, F extends object>(
  items: T[],
  initialFilters: F,
  applyFilters: (items: T[], filters: F) => T[],
) {
  const [filters, setFilters] = useState<F>(initialFilters);
  const filtered = useMemo(() => applyFilters(items, filters), [items, filters, applyFilters]);
  const pagination = usePagination(filtered);
  const { goToPage } = pagination;

  const setFilter = useCallback(
    <K extends keyof F>(key: K, value: F[K]) => {
      setFilters((previous) => ({ ...previous, [key]: value }));
      goToPage(1);
    },
    [goToPage],
  );

  return { filters, filtered, pagination, setFilter };
}