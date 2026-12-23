import { Archive, ArchiveRestore, Eye, Pencil } from 'lucide-react';
import { AckStatusBadge } from '@/components/shared/AckStatusBadge';
import { ClickableTableRow } from '@/components/shared/ClickableTableRow';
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
const COLUMN_COUNT = COLUMNS.length + 1;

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
  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
          <TableHead className={cn(TABLE_HEAD_CLASS, 'w-56')}>Aksi</TableHead>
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
              key={item.project.id}
              onActivate={() => onView(item)}
              aria-label={`Lihat detail proyek ${item.project.name}`}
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
              <TableCell className="px-4">
                <div className="flex items-center gap-1.5">
                  <RowActionButton icon={Eye} label="Lihat" onClick={() => onView(item)} />
                  {canManage &&
                    (item.project.archivedAt ? (
                      <RowActionButton
                        icon={ArchiveRestore}
                        label="Pulihkan"
                        onClick={() => onRestore(item)}
                      />
                    ) : (
                      <>
                        <RowActionButton icon={Pencil} label="Edit" onClick={() => onEdit(item)} />
                        <RowActionButton
                          icon={Archive}
                          label="Arsipkan"
                          onClick={() => onArchive(item)}
                        />
                      </>
                    ))}
                </div>
              </TableCell>
            </ClickableTableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}