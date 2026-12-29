import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TablePagination } from './TablePagination';

interface PaginationSource {
  pageItems: unknown[];
  page: number;
  totalPages: number;
  pageSize: number;
  goToPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

interface PaginatedTableProps {
  pagination: PaginationSource;
  className?: string;
  children: ReactNode;
}

export function PaginatedTable({ pagination, className, children }: PaginatedTableProps) {
  return (
    <div className={cn('overflow-hidden', className)}>
      {children}
      <TablePagination
        shownCount={pagination.pageItems.length}
        page={pagination.page}
        totalPages={pagination.totalPages}
        pageSize={pagination.pageSize}
        onPageChange={pagination.goToPage}
        onPageSizeChange={pagination.setPageSize}
      />
    </div>
  );
}