import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CategorySummary } from '@/types/procurement';

interface CategoriesTableProps {
  categories: CategorySummary[];
  emptyMessage: string;
  onEdit: (category: CategorySummary) => void;
  onDelete: (category: CategorySummary) => void;
}

const HEAD_CLASS = 'px-4 text-xs font-bold text-primary';

export function CategoriesTable({
  categories,
  emptyMessage,
  onEdit,
  onDelete,
}: CategoriesTableProps) {
  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          <TableHead className={HEAD_CLASS}>Nama kategori</TableHead>
          <TableHead className={HEAD_CLASS}>Vendor terdaftar</TableHead>
          <TableHead className={`${HEAD_CLASS} w-40`}>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.length === 0 ? (
          <TableRow>
            <TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">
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
              <TableCell className="px-4">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(category)}
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <Pencil className="size-3" />
                    Edit
                  </Button>
                  {category.vendorCount === 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onDelete(category)}
                      className="h-7 gap-1 px-2 text-xs"
                    >
                      <Trash2 className="size-3" />
                      Hapus
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}