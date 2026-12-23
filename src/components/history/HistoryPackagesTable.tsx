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
const COLUMN_COUNT = COLUMNS.length + 1;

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
  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
          <TableHead className={cn(TABLE_HEAD_CLASS, 'w-44')}>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="h-24 text-center text-sm text-muted-foreground"
            >
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          items.map((item) => (
            <ClickableTableRow
              key={item.key}
              onActivate={() => onView(item)}
              aria-label={`Lihat detail kategori ${item.categoryName}`}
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
              <TableCell className="px-4">
                <HistoryRowActions
                  onView={() => onView(item)}
                  onRestore={canRestore && !item.projectArchived ? () => onRestore(item) : undefined}
                />
              </TableCell>
            </ClickableTableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}