import { TextLink } from '@/components/shared/TextLink';
import { ClickableTableRow } from '@/components/shared/ClickableTableRow';
import { TABLE_HEAD_CLASS } from '@/components/shared/tableStyles';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { QuoteStatusText } from '@/components/vendors/QuoteStatusText';
import { formatRupiahFull, sanitizeExternalUrl } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/procurement';
import type { QuoteRow, QuoteRowHandlers } from '@/types/project';
import { hasQuoteRowAction, QuoteRowActions } from './QuoteRowActions';
import { QuoteStageBadge } from './QuoteStageBadge';
import { VendorCell } from './VendorCell';

const COLUMNS = ['Vendor', 'Status penawaran', 'Nilai penawaran', 'Dokumen', 'Status'];

interface PackageQuotesTableProps {
  rows: QuoteRow[];
  role: UserRole;
  readOnly: boolean;
  handlers: QuoteRowHandlers;
}

export function PackageQuotesTable({ rows, role, readOnly, handlers }: PackageQuotesTableProps) {
  const showActions = !readOnly && rows.some((row) => hasQuoteRowAction(row, role));
  const showOfferStatus = rows.some((row) => row.quote.status !== 'approved' && row.quote.status !== 'rejected');
  const columns = showOfferStatus ? COLUMNS : COLUMNS.filter((column) => column !== 'Status penawaran');
  const columnWidths = showOfferStatus
    ? showActions
      ? ['23%', '17%', '17%', '11%', '10%', '22%']
      : ['31%', '22%', '20%', '12%', '15%']
    : showActions
      ? ['30%', '22%', '12%', '14%', '22%']
      : ['40%', '26%', '13%', '21%'];

  return (
    <Table className="table-fixed">
      <colgroup>
        {columnWidths.map((width, index) => (
          <col key={`${columns[index] ?? 'actions'}-width`} style={{ width }} />
        ))}
      </colgroup>
      <TableHeader className="bg-muted">
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
          {showActions && <TableHead className={TABLE_HEAD_CLASS}>Aksi</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const documentUrl = sanitizeExternalUrl(row.quote.originalQuoteUrl);

          return (
            <ClickableTableRow
              key={row.quote.id}
              onActivate={() => handlers.onViewVendor(row)}
              aria-label={`Lihat detail vendor ${row.vendor?.name ?? 'tidak ditemukan'}`}
              className={cn(row.vendorArchived && 'opacity-60')}
            >
              <TableCell className="min-w-0 whitespace-normal break-words px-4 py-3">
                <VendorCell row={row} />
              </TableCell>
              {showOfferStatus && (
                <TableCell className="min-w-0 whitespace-normal break-words px-4">
                  <QuoteStatusText status={row.quote.status} />
                </TableCell>
              )}
              <TableCell className="px-4 text-xs tabular-nums">
                {row.quote.amount === null ? '—' : formatRupiahFull(row.quote.amount)}
              </TableCell>
              <TableCell className="px-4">
                {documentUrl ? (
                  <TextLink href={documentUrl} showIcon className="text-xs">
                    Lihat
                  </TextLink>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="px-4">
                <QuoteStageBadge row={row} />
              </TableCell>
              {showActions && (
                <TableCell className="whitespace-nowrap px-4">
                  <QuoteRowActions row={row} role={role} handlers={handlers} />
                </TableCell>
              )}
            </ClickableTableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}