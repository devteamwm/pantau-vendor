import { Pencil, Trash2 } from 'lucide-react';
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
import type { CategorySummary } from '@/types/procurement';

interface CategoriesTableProps {
  categories: CategorySummary[];
  emptyMessage: string;
  readOnly: boolean;
  onEdit: (category: CategorySummary) => void;
  onDelete: (category: CategorySummary) => void;
}

export function CategoriesTable({
  categories,
  emptyMessage,
  readOnly,
  onEdit,
  onDelete,
}: CategoriesTableProps) {
  const columnCount = readOnly ? 2 : 3;

  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          <TableHead className={TABLE_HEAD_CLASS}>Nama kategori</TableHead>
          <TableHead className={TABLE_HEAD_CLASS}>Vendor terdaftar</TableHead>
          {!readOnly && <TableHead className={cn(TABLE_HEAD_CLASS, 'w-40')}>Aksi</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={columnCount}
              className="h-24 text-center text-sm text-muted-foreground"
            >
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          categories.map((category) => (
            <TableRow key={category.id}>
              <TableCell className="px-4 text-xs font-semibold">{category.name}</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {category.vendorCount} vendor
              </TableCell>
              {!readOnly && (
                <TableCell className="px-4">
                  <div className="flex items-center gap-1.5">
                    <RowActionButton icon={Pencil} label="Edit" onClick={() => onEdit(category)} />
                    {category.vendorCount === 0 && (
                      <RowActionButton
                        icon={Trash2}
                        label="Hapus"
                        onClick={() => onDelete(category)}
                      />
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