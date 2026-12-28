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
import type { HistoryProject } from '@/types/history';
import { HistoryRowActions } from './HistoryRowActions';
import { HistoryStatusBadge } from './HistoryStatusBadge';

const COLUMNS = ['Proyek', 'Kategori', 'Disetujui', 'Status', 'Diarsipkan', 'Oleh'];

interface HistoryProjectsTableProps {
  items: HistoryProject[];
  userNamesByEmail: Record<string, string>;
  emptyMessage: string;
  canRestore: boolean;
  onView: (item: HistoryProject) => void;
  onRestore: (item: HistoryProject) => void;
}

export function HistoryProjectsTable({
  items,
  userNamesByEmail,
  emptyMessage,
  canRestore,
  onView,
  onRestore,
}: HistoryProjectsTableProps) {
  const showActions = canRestore && items.length > 0;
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
              key={item.project.id}
              tabIndex={0}
              aria-label={`Buka detail arsip proyek ${item.project.name}`}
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
              <TableCell className="px-4 py-3 text-xs font-semibold">{item.project.name}</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">{item.packages.length} kategori</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">{item.approvedCount} kategori</TableCell>
              <TableCell className="px-4">
                <HistoryStatusBadge status={item.status} />
              </TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {formatNumericDateId(item.project.archivedAt)}
              </TableCell>
              <TableCell className="px-4 text-xs">
                {formatActor(item.project.archivedBy, userNamesByEmail)}
              </TableCell>
              {showActions && (
                <TableCell className="px-4" onClick={(event) => event.stopPropagation()}>
                  <HistoryRowActions onRestore={() => onRestore(item)} />
                </TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}