import { StatusBadge } from '@/components/shared/StatusBadge';
import { TextLink } from '@/components/shared/TextLink';
import { normalizeWhatsAppUrl } from '@/lib/formatters';
import type { QuoteRow } from '@/types/project';

interface VendorCellProps {
  row: QuoteRow;
}

export function VendorCell({ row }: VendorCellProps) {
  const { vendor, vendorArchived } = row;
  const whatsAppUrl = normalizeWhatsAppUrl(vendor?.chatContact);

  return (
    <div className="grid min-w-0 gap-0.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="max-w-full break-words text-left text-xs font-semibold">
          {vendor?.name ?? 'Vendor tidak ditemukan'}
        </span>
        {vendorArchived && <StatusBadge tone="archived">Arsip</StatusBadge>}
      </div>
      {vendor?.pic &&
        (whatsAppUrl ? (
          <TextLink href={whatsAppUrl} showIcon className="max-w-full break-words text-[10px]">
            {vendor.pic}
          </TextLink>
        ) : (
          <p className="max-w-full break-words text-[10px] text-muted-foreground">{vendor.pic}</p>
        ))}
    </div>
  );
}