import { useEffect, useRef, useState, type ReactNode } from 'react';
import { History, X } from 'lucide-react';
import { InfoField } from '@/components/shared/InfoField';
import { TextLink } from '@/components/shared/TextLink';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { QuoteStatusText } from '@/components/vendors/QuoteStatusText';
import {
  formatNumericDateId,
  formatRupiahFull,
  formatShortDateId,
  normalizeWhatsAppUrl,
  sanitizeExternalUrl,
} from '@/lib/formatters';
import { getReviewAspectLabel } from '@/lib/reviews';
import { formatActor } from '@/lib/user';
import type { TimelineEvent } from '@/types/history';
import type { QuoteRow } from '@/types/project';
import type { QuoteReviewState } from '@/types/review';
import { QuoteStageBadge } from './QuoteStageBadge';
import { VendorHistoryView } from './VendorHistoryView';

interface DialogSectionProps {
  title: string;
  children: ReactNode;
}

function DialogSection({ title, children }: DialogSectionProps) {
  return (
    <section className="space-y-3.5">
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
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
  const [view, setView] = useState<'detail' | 'history'>('detail');
  const historyButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) setView('detail');
  }, [open]);

  if (!row) return null;

  const { quote, vendor } = row;
  const vendorName = vendor?.name ?? 'Vendor tidak ditemukan';
  const whatsAppUrl = normalizeWhatsAppUrl(vendor?.chatContact);
  const documentUrl = sanitizeExternalUrl(quote.originalQuoteUrl);
  const reviews = state?.reviews ?? [];
  const latestEvent = [...events].sort(
    (a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0),
  )[0];

  const returnToDetail = () => {
    setView('detail');
    requestAnimationFrame(() => historyButtonRef.current?.focus());
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && view === 'history') {
      returnToDetail();
      return;
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={
          view === 'history'
            ? 'flex h-[min(680px,90dvh)] flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 sm:max-w-3xl'
            : 'flex h-[min(760px,90dvh)] flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 sm:max-w-3xl'
        }
      >
        <button
          type="button"
          aria-label="Tutup"
          onClick={() => handleOpenChange(false)}
          className="absolute right-6 top-6 z-20 flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        {view === 'history' ? (
          <VendorHistoryView
            vendorName={vendorName}
            packageName={packageName}
            events={events}
            onClose={returnToDetail}
          />
        ) : (
          <>
            <DialogHeader className="shrink-0 border-b px-6 py-6 pr-16 text-left">
              <DialogTitle className="flex items-center gap-2.5 text-[22px] text-primary">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/5">
                  <History className="size-4" aria-hidden="true" />
                </span>
                {vendorName}
              </DialogTitle>
              <DialogDescription className="text-[13px]">
                Kategori {packageName}, {projectName}
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              <div className="grid gap-8 md:grid-cols-2">
                <DialogSection title="Info vendor">
                  <dl className="grid gap-3.5">
                    <InfoField label="Kategori">
                      {vendorCategoryName}
                    </InfoField>
                    <InfoField label="Kontak / PIC">
                      {vendor?.pic || '—'}
                    </InfoField>
                    <InfoField label="Chat vendor (WhatsApp)">
                      <span>{vendor?.chatContact || '—'}</span>
                      {whatsAppUrl && (
                        <TextLink
                          href={whatsAppUrl}
                          showIcon
                          className="text-xs"
                        >
                          Pratinjau tautan WhatsApp
                        </TextLink>
                      )}
                    </InfoField>
                    <InfoField label="Deskripsi">
                      {vendor?.description || '—'}
                    </InfoField>
                    <InfoField label="Hasil review">
                      {reviews.length === 0 ? (
                        <span>Belum ada review.</span>
                      ) : (
                        <ul className="grid gap-3">
                          {reviews.map((review) => (
                            <li
                              key={review.id}
                              className="rounded-lg border p-3"
                            >
                              <p className="text-xs font-semibold">
                                {getReviewAspectLabel(review.aspect)}
                              </p>
                              <p className="mt-1 text-sm">{review.note}</p>
                              <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                                {formatNumericDateId(review.createdAt)} · oleh{' '}
                                {formatActor(
                                  review.createdBy,
                                  userNamesByEmail,
                                )}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </InfoField>
                  </dl>
                </DialogSection>

                <DialogSection title="Penawaran">
                  <dl className="grid gap-3.5">
                    <InfoField label="Status">
                      <QuoteStageBadge row={row} />
                    </InfoField>
                    <InfoField label="Status penawaran">
                      <QuoteStatusText status={quote.status} />
                    </InfoField>
                    <InfoField label="Nilai penawaran">
                      <span className="text-lg">
                        {quote.amount === null
                          ? '—'
                          : formatRupiahFull(quote.amount)}
                      </span>
                    </InfoField>
                    <InfoField label="Catatan">{quote.notes || '—'}</InfoField>
                    <InfoField label="Dokumen">
                      {documentUrl ? (
                        <TextLink
                          href={documentUrl}
                          showIcon
                          className="text-xs"
                        >
                          Lihat dokumen
                        </TextLink>
                      ) : (
                        '—'
                      )}
                    </InfoField>
                  </dl>
                </DialogSection>
              </div>

              <div className="mt-6 flex items-center gap-3.5 rounded-[10px] border bg-muted/60 p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/5 text-primary">
                  <History className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary">
                    Riwayat vendor ({events.length})
                  </p>
                  <p
                    className="mt-1 truncate text-[13px] text-muted-foreground"
                    title={latestEvent?.title}
                  >
                    {latestEvent
                      ? `${formatShortDateId(latestEvent.at)}, ${latestEvent.title}`
                      : 'Belum ada aktivitas vendor.'}
                  </p>
                </div>
                <Button
                  ref={historyButtonRef}
                  variant="outline"
                  className="h-11 px-5"
                  onClick={() => setView('history')}
                >
                  Lihat riwayat
                </Button>
              </div>
            </div>

            <div className="flex shrink-0 justify-end border-t px-6 py-3.5">
              <Button
                variant="outline"
                className="h-11 bg-muted px-5"
                onClick={() => onOpenChange(false)}
              >
                Tutup
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
