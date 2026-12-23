import type { ReactNode } from 'react';
import { InfoField } from '@/components/shared/InfoField';
import { TextLink } from '@/components/shared/TextLink';
import { TimelineList } from '@/components/shared/TimelineList';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { QuoteStatusText } from '@/components/vendors/QuoteStatusText';
import {
  formatNumericDateId,
  formatRupiahFull,
  normalizeWhatsAppUrl,
  sanitizeExternalUrl,
} from '@/lib/formatters';
import { formatActor } from '@/lib/user';
import { getReviewAspectLabel } from '@/lib/reviews';
import type { TimelineEvent } from '@/types/history';
import type { QuoteRow } from '@/types/project';
import type { QuoteReviewState } from '@/types/review';
import { QuoteStageBadge } from './QuoteStageBadge';

interface DialogSectionProps {
  title: string;
  children: ReactNode;
}

function DialogSection({ title, children }: DialogSectionProps) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold text-primary">{title}</h3>
      {children}
    </section>
  );
}

interface VendorQuoteDialogProps {
  row: QuoteRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageName: string;
  projectName: string;
  vendorCategoryName: string;
  userNamesByEmail: Record<string, string>;
  state?: QuoteReviewState;
  events: TimelineEvent[];
}

export function VendorQuoteDialog({
  row,
  open,
  onOpenChange,
  packageName,
  projectName,
  vendorCategoryName,
  userNamesByEmail,
  state,
  events,
}: VendorQuoteDialogProps) {
  if (!row) return null;

  const { quote, vendor } = row;
  const whatsAppUrl = normalizeWhatsAppUrl(vendor?.chatContact);
  const documentUrl = sanitizeExternalUrl(quote.originalQuoteUrl);
  const reviews = state?.reviews ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-xl font-bold">
            {vendor?.name ?? 'Vendor tidak ditemukan'}
          </DialogTitle>
          <DialogDescription>
            Kategori {packageName} · {projectName}
          </DialogDescription>
        </DialogHeader>
        <Separator />

        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          <DialogSection title="Info vendor">
            <dl className="grid gap-4">
              <InfoField label="Kategori">{vendorCategoryName}</InfoField>
              <InfoField label="Kontak / PIC">{vendor?.pic || '—'}</InfoField>
              <InfoField label="Chat Vendor (WhatsApp)">
                <span>{vendor?.chatContact || '—'}</span>
                {whatsAppUrl && (
                  <TextLink href={whatsAppUrl} showIcon className="text-xs">
                    Pratinjau tautan WhatsApp
                  </TextLink>
                )}
              </InfoField>
              <InfoField label="Deskripsi">{vendor?.description || '—'}</InfoField>
            </dl>
          </DialogSection>

          <DialogSection title="Penawaran">
            <dl className="grid gap-4">
              <InfoField label="Status">
                <QuoteStageBadge row={row} />
              </InfoField>
              <InfoField label="Status penawaran">
                <QuoteStatusText status={quote.status} />
              </InfoField>
              <InfoField label="Nilai penawaran">
                {quote.amount === null ? '—' : formatRupiahFull(quote.amount)}
              </InfoField>
              <InfoField label="Catatan">{quote.notes || '—'}</InfoField>
              <InfoField label="Dokumen">
                {documentUrl ? (
                  <TextLink href={documentUrl} showIcon className="text-xs">
                    Lihat dokumen
                  </TextLink>
                ) : (
                  '—'
                )}
              </InfoField>
            </dl>
          </DialogSection>

          <DialogSection title="Hasil review">
            {reviews.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada review.</p>
            ) : (
              <ul className="grid gap-3">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-lg border p-3">
                    <p className="text-xs font-semibold">{getReviewAspectLabel(review.aspect)}</p>
                    <p className="mt-1 text-sm">{review.note}</p>
                    <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                      {formatNumericDateId(review.createdAt)} · oleh{' '}
                      {formatActor(review.createdBy, userNamesByEmail)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </DialogSection>

          <DialogSection title="Riwayat vendor">
            <TimelineList events={events} />
          </DialogSection>
        </div>
      </DialogContent>
    </Dialog>
  );
}