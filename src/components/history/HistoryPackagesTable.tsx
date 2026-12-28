import { TABLE_HEAD_CLASS } from '@/components/shared/tableStyles';
import { ClickableTableRow } from '@/components/shared/ClickableTableRow';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatNumericDateId } from '@/lib/formatters';
import { formatActor } from '@/lib/user';
import { cn } from '@/lib/utils';
import type { HistoryPackage } from '@/types/history';
import { HistoryRowActions } from './HistoryRowActions';

const COLUMNS = ['Kategori', 'Proyek', 'Vendor', 'Diarsipkan', 'Oleh'];

interface HistoryPackagesTableProps {
  items: HistoryPackage[];
  userNamesByEmail: Record<string, string>;
  emptyMessage: string;
  canRestore: boolean;
  onView: (item: HistoryPackage) => void;
  onRestore: (item: HistoryPackage) => void;
}

export function HistoryPackagesTable({
  items,
  userNamesByEmail,
  emptyMessage,
  canRestore,
  onView,
  onRestore,
}: HistoryPackagesTableProps) {
  const showActions = canRestore && items.some((item) => !item.projectArchived);
  const columnCount = COLUMNS.length + Number(showActions);

  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
          {showActions && <TableHead className={cn(TABLE_HEAD_CLASS, 'w-44')}>Aksi</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={columnCount}
              className="h-24 text-center text-sm text-muted-foreground"
            >
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          items.map((item) => (
            <TableRow
              key={item.key}
              tabIndex={0}
              aria-label={`Buka detail arsip kategori ${item.categoryName}`}
              className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
              onClick={() => onView(item)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onView(item);
                }
              }}
            >
              <TableCell className="px-4 py-3 text-xs">{item.categoryName}</TableCell>
              <TableCell className="px-4 text-xs font-semibold">{item.projectName}</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">{item.quotes.length} vendor</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {formatNumericDateId(item.archivedAt)}
              </TableCell>
              <TableCell className="px-4 text-xs">
                {formatActor(item.archivedBy, userNamesByEmail)}
              </TableCell>
              {showActions && (
                <TableCell className="px-4" onClick={(event) => event.stopPropagation()}>
                  <HistoryRowActions
                    onRestore={!item.projectArchived ? () => onRestore(item) : undefined}
                  />
                </TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}