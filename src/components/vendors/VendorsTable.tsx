import { Eye, Pencil, Trash2 } from 'lucide-react';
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

const COLUMNS = ['Vendor', 'Kategori', 'Kontak & Chat', 'Penawaran'];
const COLUMN_COUNT = COLUMNS.length + 1;

interface VendorsTableProps {
  items: VendorListItem[];
  emptyMessage: string;
  canManage: boolean;
  onView: (vendor: Vendor) => void;
  onEdit: (vendor: Vendor) => void;
  onDelete: (vendor: Vendor) => void;
}

export function VendorsTable({
  items,
  emptyMessage,
  canManage,
  onView,
  onEdit,
  onDelete,
}: VendorsTableProps) {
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
          items.map((item) => {
            const { vendor } = item;
            return (
              <TableRow key={vendor.id}>
                <TableCell className="px-4 py-3">
                  <p className="text-xs font-semibold">{vendor.name}</p>
                  {vendor.description && (
                    <p className="max-w-64 truncate text-[10px] text-muted-foreground">
                      {vendor.description}
                    </p>
                  )}
                </TableCell>
                <TableCell className="px-4 text-xs">{item.categoryName}</TableCell>
                <TableCell className="px-4">
                  <VendorContact vendor={vendor} />
                </TableCell>
                <TableCell className="px-4">
                  <VendorOfferBadges item={item} />
                </TableCell>
                <TableCell className="px-4">
                  <div className="flex items-center gap-1.5">
                    <RowActionButton icon={Eye} label="Lihat" onClick={() => onView(vendor)} />
                    {canManage && (
                      <RowActionButton icon={Pencil} label="Edit" onClick={() => onEdit(vendor)} />
                    )}
                    {canManage && !item.hasQuotes && (
                      <RowActionButton
                        icon={Trash2}
                        label="Hapus"
                        onClick={() => onDelete(vendor)}
                      />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}