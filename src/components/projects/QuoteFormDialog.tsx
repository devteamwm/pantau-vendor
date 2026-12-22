import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AmountField } from '@/components/shared/AmountField';
import { AttachmentField } from '@/components/shared/AttachmentField';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { OptionSelect } from '@/components/shared/OptionSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VendorFormDialog } from '@/components/vendors/VendorFormDialog';
import { QUOTE_PROGRESS_OPTIONS } from '@/config/projects';
import { QUOTE_STATUS_LABELS } from '@/config/quote';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { createAttachmentValue, resolveAttachment } from '@/lib/attachments';
import { getErrorMessage } from '@/lib/errors';
import { parseRupiahInput } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { AttachmentValue } from '@/types/attachment';
import type { Category, Project, Quote, QuoteStatus, Vendor } from '@/types/procurement';
import type { QuoteFormValues } from '@/types/project';
import type { VendorFormValues } from '@/types/vendor';

interface QuoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote?: Quote;
  defaultProjectId?: string;
  vendors: Vendor[];
  projects: Project[];
  categories: Category[];
  onSubmit: (values: QuoteFormValues) => Promise<void>;
  onCreateVendor: (values: VendorFormValues) => Promise<Vendor>;
  onCreateCategory: (name: string) => Promise<Category>;
}

export function QuoteFormDialog({
  open,
  onOpenChange,
  quote,
  defaultProjectId,
  vendors,
  projects,
  categories,
  onSubmit,
  onCreateVendor,
  onCreateCategory,
}: QuoteFormDialogProps) {
  const [vendorId, setVendorId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState<QuoteStatus | ''>('');
  const [notes, setNotes] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [attachment, setAttachment] = useState<AttachmentValue>(createAttachmentValue());
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();
  const vendorDialog = useDialogState<Vendor>();

  const decided = quote?.status === 'approved' || quote?.status === 'rejected';
  const locked = quote?.status === 'approved';
  const needsAmount = !decided && status !== 'waiting';

  useEffect(() => {
    if (open) {
      setVendorId(quote?.vendorId ?? '');
      setProjectId(quote?.projectId ?? defaultProjectId ?? '');
      setStatus(quote ? quote.status : '');
      setNotes(quote?.notes ?? '');
      setAmountInput(
        quote?.amount !== null && quote?.amount !== undefined ? String(quote.amount) : '',
      );
      setAttachment(createAttachmentValue(quote?.originalQuoteUrl));
      setError(null);
    }
  }, [open, quote, defaultProjectId]);

  const vendorOptions = useMemo(
    () => vendors.map((vendor) => ({ value: vendor.id, label: vendor.name })),
    [vendors],
  );
  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects],
  );

  const handleCreateVendor = async (values: VendorFormValues) => {
    const created = await onCreateVendor(values);
    setVendorId(created.id);
  };

  const handleSubmit = async () => {
    if (!vendorId) {
      setError('Vendor wajib dipilih.');
      return;
    }
    if (!projectId) {
      setError('Proyek wajib dipilih.');
      return;
    }
    if (!decided && !status) {
      setError('Status penawaran wajib dipilih.');
      return;
    }
    const amount = parseRupiahInput(amountInput);
    if (amountInput.trim() && amount === null) {
      setError('Format nilai penawaran tidak dikenali. Gunakan angka Rupiah (mis. 1720000000 atau 1,72 M).');
      return;
    }
    if (needsAmount && amount === null) {
      setError('Nilai penawaran wajib diisi kecuali masih menunggu harga.');
      return;
    }
    const resolved = resolveAttachment(attachment, quote?.originalQuoteUrl ?? '');
    if (resolved.error) {
      setError(resolved.error);
      return;
    }

    const finalStatus: QuoteStatus = quote && decided ? quote.status : (status as QuoteStatus);

    try {
      await run(() =>
        onSubmit({
          id: quote?.id,
          vendorId,
          projectId,
          status: finalStatus,
          amount,
          notes: notes.trim(),
          originalQuoteUrl: resolved.url,
          attachment: resolved.file,
        }),
      );
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan penawaran.'));
    }
  };

  return (
    <>
      <FormDialog
        open={open && !vendorDialog.open}
        onOpenChange={onOpenChange}
        title={quote ? 'Edit Penawaran Vendor' : 'Tambah Penawaran Vendor'}
        onSubmit={() => void handleSubmit()}
        submitting={pending}
        contentClassName="sm:max-w-3xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="quote-vendor" label="Vendor" required>
            <div className="flex">
              <OptionSelect
                id="quote-vendor"
                value={vendorId}
                onChange={setVendorId}
                options={vendorOptions}
                placeholder="Pilih vendor"
                disabled={Boolean(quote)}
                className={cn('min-w-0 flex-1', !quote && 'rounded-r-none')}
              />
              {!quote && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Tambah vendor baru"
                  onClick={() => vendorDialog.show()}
                  className="size-11 shrink-0 rounded-l-none border-l-0"
                >
                  <Plus className="size-4" />
                </Button>
              )}
            </div>
          </FormField>

          <FormField id="quote-project" label="Proyek" required>
            <OptionSelect
              id="quote-project"
              value={projectId}
              onChange={setProjectId}
              options={projectOptions}
              placeholder="Pilih proyek"
              disabled={Boolean(quote)}
            />
          </FormField>

          <FormField
            id="quote-status"
            label="Status penawaran"
            required
            description={decided ? 'Status ditentukan oleh persetujuan Approver.' : undefined}
          >
            {quote && decided ? (
              <Input id="quote-status" value={QUOTE_STATUS_LABELS[quote.status]} disabled className="h-11" />
            ) : (
              <OptionSelect
                id="quote-status"
                value={status}
                onChange={(value) => setStatus(value as QuoteStatus)}
                options={QUOTE_PROGRESS_OPTIONS}
                placeholder="Pilih status penawaran"
              />
            )}
          </FormField>

          <FormField id="quote-notes" label="Catatan">
            <Input
              id="quote-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Opsional, mis. Sudah termasuk instalasi & garansi 1 tahun"
              className="h-11"
            />
          </FormField>

          <FormField
            id="quote-amount"
            label="Nilai penawaran"
            required={needsAmount}
            description={
              locked
                ? 'Nilai dikunci karena penawaran sudah di-ACC.'
                : 'Boleh dikosongkan jika masih menunggu harga.'
            }
            className="sm:col-span-2"
          >
            <AmountField
              id="quote-amount"
              value={amountInput}
              onChange={setAmountInput}
              disabled={locked}
            />
          </FormField>

          <FormField
            id="quote-document-link"
            label="Dokumen penawaran asli (opsional)"
            description="Tempel tautan atau upload dokumen ke folder Google Drive tim agar Approver dapat meninjaunya."
            className="sm:col-span-2"
          >
            <AttachmentField
              id="quote-document"
              value={attachment}
              onChange={setAttachment}
              existingUrl={quote?.originalQuoteUrl}
              locked={locked}
              linkPlaceholder="https://drive.google.com/..."
              linkHint="Pastikan tautan sudah bisa diakses"
            />
          </FormField>
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </FormDialog>

      <VendorFormDialog
        open={vendorDialog.open}
        onOpenChange={vendorDialog.setOpen}
        categories={categories}
        onSubmit={handleCreateVendor}
        onCreateCategory={onCreateCategory}
      />
    </>
  );
}