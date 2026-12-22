import { DataCard } from '@/components/shared/DataCard';
import { InfoField } from '@/components/shared/InfoField';
import { TextLink } from '@/components/shared/TextLink';
import { normalizeWhatsAppUrl } from '@/lib/formatters';
import type { Vendor } from '@/types/procurement';

interface VendorInfoCardProps {
  vendor: Vendor;
  categoryName: string;
}

export function VendorInfoCard({ vendor, categoryName }: VendorInfoCardProps) {
  const whatsAppUrl = normalizeWhatsAppUrl(vendor.chatContact);

  return (
    <DataCard title="Info vendor">
      <dl className="space-y-4">
        <InfoField label="Kategori">{categoryName}</InfoField>
        <InfoField label="Kontak / PIC">{vendor.pic || '—'}</InfoField>
        <InfoField label="Chat Vendor (WhatsApp)">
          <span>{vendor.chatContact || '—'}</span>
          {whatsAppUrl && (
            <TextLink href={whatsAppUrl} showIcon className="text-[10px]">
              Pratinjau tautan WhatsApp
            </TextLink>
          )}
        </InfoField>
        <InfoField label="Deskripsi">{vendor.description || '—'}</InfoField>
      </dl>
    </DataCard>
  );
}