import { StatusBadge } from '@/components/shared/StatusBadge';
import { TextLink } from '@/components/shared/TextLink';
import { normalizeWhatsAppUrl } from '@/lib/formatters';
import type { QuoteRow } from '@/types/project';

interface VendorCellProps {
  row: QuoteRow;
  onView: () => void;
}

export function VendorCell({ row, onView }: VendorCellProps) {
  const { vendor, vendorArchived } = row;
  const whatsAppUrl = normalizeWhatsAppUrl(vendor?.chatContact);

  return (
    <div className="grid gap-0.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onView}
          className="w-fit text-left text-xs font-semibold underline underline-offset-2 hover:opacity-80"
        >
          {vendor?.name ?? 'Vendor tidak ditemukan'}
        </button>
        {vendorArchived && <StatusBadge tone="archived">Arsip</StatusBadge>}
      </div>
      {vendor?.pic &&
        (whatsAppUrl ? (
          <TextLink href={whatsAppUrl} showIcon className="text-[10px]">
            {vendor.pic}
          </TextLink>
        ) : (
          <p className="text-[10px] text-muted-foreground">{vendor.pic}</p>
        ))}
    </div>
  );
}