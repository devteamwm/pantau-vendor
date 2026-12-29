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
import type { Vendor } from '@/types/procurement';
import type { VendorListItem } from '@/types/vendor';
import { VendorContact } from './VendorContact';
import { VendorOfferBadges } from './VendorOfferBadges';

const CATEGORY_COLUMN = 'Kategori';
const COLUMNS = ['Vendor', CATEGORY_COLUMN, 'Kontak & Chat', 'Penawaran'];

interface VendorsTableProps {
  items: VendorListItem[];
  emptyMessage: string;
  canManage: boolean;
  showCategory?: boolean;
  onView: (vendor: Vendor) => void;
  onEdit?: (vendor: Vendor) => void;
  onDelete?: (vendor: Vendor) => void;
}

export function VendorsTable({
  items,
  emptyMessage,
  canManage,
  showCategory = true,
  onView,
  onEdit,
  onDelete,
}: VendorsTableProps) {
  const columns = showCategory ? COLUMNS : COLUMNS.filter((column) => column !== CATEGORY_COLUMN);
  const showActions =
    canManage &&
    ((Boolean(onEdit) && items.length > 0) ||
      (Boolean(onDelete) && items.some((item) => !item.hasQuotes)));
  const columnCount = columns.length + Number(showActions);

  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {columns.map((column) => (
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
          items.map((item) => {
            const { vendor } = item;
            return (
              <TableRow
                key={vendor.id}
                tabIndex={0}
                aria-label={`Buka detail vendor ${vendor.name}`}
                className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => onView(vendor)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onView(vendor);
                  }
                }}
              >
                <TableCell className="px-4 py-3">
                  <p className="text-xs font-semibold">{vendor.name}</p>
                  {vendor.description && (
                    <p className="max-w-64 truncate text-[10px] text-muted-foreground">
                      {vendor.description}
                    </p>
                  )}
                </TableCell>
                {showCategory && (
                  <TableCell className="px-4 text-xs">{item.categoryName}</TableCell>
                )}
                <TableCell className="px-4" onClick={(event) => event.stopPropagation()}>
                  <VendorContact vendor={vendor} />
                </TableCell>
                <TableCell className="px-4">
                  <VendorOfferBadges item={item} />
                </TableCell>
                {showActions && (
                  <TableCell className="px-4" onClick={(event) => event.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      {onEdit && (
                        <RowActionButton
                          icon={Pencil}
                          label="Edit"
                          onClick={() => onEdit(vendor)}
                        />
                      )}
                      {onDelete && !item.hasQuotes && (
                        <RowActionButton
                          icon={Trash2}
                          label="Hapus"
                          onClick={() => onDelete(vendor)}
                        />
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}