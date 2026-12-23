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
import type { Quote, Vendor } from '@/types/procurement';
import { HistoryQuoteStatus } from './HistoryQuoteStatus';

const COLUMNS = ['Vendor', 'Nilai penawaran', 'Dokumen', 'Status'];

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
  quotes: Quote[];
  vendorMap: Map<string, Vendor>;
  onOpenVendor: (vendorId: string) => void;
}

export function PackageVendorsTable({ quotes, vendorMap, onOpenVendor }: PackageVendorsTableProps) {
  return (
    <Table>
      <TableHeader className="bg-muted">
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column} className={TABLE_HEAD_CLASS}>
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {quotes.map((quote) => {
          const vendor = vendorMap.get(quote.vendorId);
          const documentUrl = sanitizeExternalUrl(quote.originalQuoteUrl);

          return (
            <ClickableTableRow
              key={quote.id}
              onActivate={() => {
                if (vendor) onOpenVendor(vendor.id);
              }}
              aria-label={`Lihat detail vendor ${vendor?.name ?? 'tidak ditemukan'}`}
            >
              <TableCell className="px-4 py-3">
                <p className="text-xs font-semibold">{vendor?.name ?? 'Vendor tidak ditemukan'}</p>
                <VendorPic vendor={vendor} />
              </TableCell>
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
                <HistoryQuoteStatus status={quote.status} />
              </TableCell>
            </ClickableTableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}