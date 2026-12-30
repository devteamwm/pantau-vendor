import { TABLE_HEAD_CLASS } from '@/components/shared/tableStyles';
import { ClickableTableRow } from '@/components/shared/ClickableTableRow';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatNumericDateId, formatRupiahFull } from '@/lib/formatters';
import type { VendorQuoteRow } from '@/types/vendor';
import { QuoteStatusText } from './QuoteStatusText';
import { VendorQuoteStatusBadges } from './VendorQuoteStatusBadges';

const COLUMNS = ['Proyek', 'Kategori', 'Nilai', 'Status penawaran', 'Status', 'Tanggal'];

interface VendorQuotesTableProps {
  rows: VendorQuoteRow[];
  emptyMessage: string;
  onOpenProject: (projectId: string) => void;
}

export function VendorQuotesTable({ rows, emptyMessage, onOpenProject }: VendorQuotesTableProps) {
  const showOfferStatus = rows.some(
    (row) => row.quote.status !== 'approved' && row.quote.status !== 'rejected',
  );
  const columns = showOfferStatus ? COLUMNS : COLUMNS.filter((column) => column !== 'Status penawaran');

  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={columns.length}
              className="h-24 text-center text-sm text-muted-foreground"
            >
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => (
            <ClickableTableRow
              key={row.quote.id}
              onActivate={() => onOpenProject(row.quote.projectId)}
              aria-label={`Lihat detail proyek ${row.projectName}`}
            >
              <TableCell className="px-4">
                <Button
                  type="button"
                  variant="link"
                  onClick={() => onOpenProject(row.quote.projectId)}
                  className="h-auto p-0 text-xs font-semibold hover:no-underline"
                >
                  {row.projectName}
                </Button>
              </TableCell>
              <TableCell className="px-4 text-xs">{row.categoryName}</TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {row.quote.amount === null ? '—' : formatRupiahFull(row.quote.amount)}
              </TableCell>
              {showOfferStatus && (
                <TableCell className="px-4">
                  <QuoteStatusText status={row.quote.status} />
                </TableCell>
              )}
              <TableCell className="px-4">
                <VendorQuoteStatusBadges row={row} />
              </TableCell>
              <TableCell className="px-4 text-xs tabular-nums">
                {formatNumericDateId(row.quote.createdAt)}
              </TableCell>
            </ClickableTableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}