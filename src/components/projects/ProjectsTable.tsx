import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { AckStatusBadge } from '@/components/shared/AckStatusBadge';
import { RowActionButton } from '@/components/shared/RowActionButton';
import { TABLE_HEAD_CLASS } from '@/components/shared/tableStyles';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { ProjectListItem } from '@/types/project';

const COLUMNS = ['Nama proyek', 'Kategori', 'Disetujui', 'Status'];

interface ProjectsTableProps {
  items: ProjectListItem[];
  emptyMessage: string;
  canManage: boolean;
  onView: (item: ProjectListItem) => void;
  onEdit: (item: ProjectListItem) => void;
  onArchive: (item: ProjectListItem) => void;
  onRestore: (item: ProjectListItem) => void;
}

export function ProjectsTable({
  items,
  emptyMessage,
  canManage,
  onView,
  onEdit,
  onArchive,
  onRestore,
}: ProjectsTableProps) {
  const showActions = canManage && items.length > 0;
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
          {showActions && <TableHead className={cn(TABLE_HEAD_CLASS, 'w-56')}>Aksi</TableHead>}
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
              aria-label={`Buka detail proyek ${item.project.name}`}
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
              <TableCell className="px-4 text-xs tabular-nums">
                {item.ready ? `${item.packageCount} kategori` : '—'}
              </TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {item.ready ? `${item.approvedCount} kategori` : '—'}
              </TableCell>
              <TableCell className="px-4">
                {item.ready ? <AckStatusBadge status={item.status} /> : '—'}
              </TableCell>
              {showActions && (
                <TableCell className="px-4" onClick={(event) => event.stopPropagation()}>
                  <div className="flex items-center gap-1.5">
                    {item.project.archivedAt ? (
                      <RowActionButton
                        icon={ArchiveRestore}
                        label="Pulihkan"
                        onClick={() => onRestore(item)}
                      />
                    ) : (
                      <>
                        {!item.project.finishedAt && (
                          <RowActionButton icon={Pencil} label="Edit" onClick={() => onEdit(item)} />
                        )}
                        <RowActionButton
                          icon={Archive}
                          label="Arsipkan"
                          onClick={() => onArchive(item)}
                        />
                      </>
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}