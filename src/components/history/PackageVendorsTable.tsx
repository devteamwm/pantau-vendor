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
import { formatRupiahFull, normalizeWhatsAppUrl, sanitizeExternalUrl } from '@/lib/formatters';
import type { Vendor } from '@/types/procurement';
import type { QuoteRow } from '@/types/project';
import { QuoteStageBadge } from '@/components/projects/QuoteStageBadge';
import { QuoteStatusText } from '@/components/vendors/QuoteStatusText';

const COLUMNS = ['Vendor', 'Status penawaran', 'Nilai penawaran', 'Dokumen', 'Status'];

function VendorPic({ vendor }: { vendor: Vendor | undefined }) {
  if (!vendor?.pic) return null;
  const whatsAppUrl = normalizeWhatsAppUrl(vendor.chatContact);

  return whatsAppUrl ? (
    <TextLink href={whatsAppUrl} showIcon className="text-[10px]">
      {vendor.pic}
    </TextLink>
  ) : (
    <p className="text-[10px] text-muted-foreground">{vendor.pic}</p>
  );
}

interface PackageVendorsTableProps {
  rows: QuoteRow[];
  onViewQuote: (quoteId: string) => void;
}

export function PackageVendorsTable({ rows, onViewQuote }: PackageVendorsTableProps) {
  const showOfferStatus = rows.some((row) => row.quote.status !== 'approved' && row.quote.status !== 'rejected');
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
        {rows.map((row) => {
          const { quote, vendor } = row;
          const documentUrl = sanitizeExternalUrl(quote.originalQuoteUrl);

          return (
            <ClickableTableRow
              key={quote.id}
              onActivate={() => onViewQuote(quote.id)}
              aria-label={`Lihat detail vendor ${vendor?.name ?? 'tidak ditemukan'}`}
            >
              <TableCell className="px-4 py-3">
                <p className="text-xs font-semibold">{vendor?.name ?? 'Vendor tidak ditemukan'}</p>
                <VendorPic vendor={vendor} />
              </TableCell>
              {showOfferStatus && (
                <TableCell className="px-4">
                  <QuoteStatusText status={quote.status} />
                </TableCell>
              )}
              <TableCell className="px-4 text-xs tabular-nums">
                {quote.amount === null ? '—' : formatRupiahFull(quote.amount)}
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
            </ClickableTableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}