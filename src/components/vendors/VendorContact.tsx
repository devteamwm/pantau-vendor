import { TextLink } from '@/components/shared/TextLink';
import { normalizeWhatsAppUrl } from '@/lib/formatters';
import type { Vendor } from '@/types/procurement';

interface VendorContactProps {
  vendor: Vendor;
}

export function VendorContact({ vendor }: VendorContactProps) {
  const whatsAppUrl = normalizeWhatsAppUrl(vendor.chatContact);

  return (
    <div className="grid gap-0.5">
      <p className="text-xs font-semibold">{vendor.pic || '—'}</p>
      {whatsAppUrl && (
        <TextLink href={whatsAppUrl} className="text-[10px]">
          Chat WhatsApp
        </TextLink>
      )}
    </div>
  );
}