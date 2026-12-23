import { useEffect, useMemo, useState } from 'react';
import { AttachmentField } from '@/components/shared/AttachmentField';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { OptionSelect } from '@/components/shared/OptionSelect';
import { Input } from '@/components/ui/input';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { createAttachmentValue, resolveAttachment } from '@/lib/attachments';
import { getErrorMessage } from '@/lib/errors';
import { parseRupiahInput } from '@/lib/formatters';
import type { AttachmentValue } from '@/types/attachment';
import type { Category, Project, Quote, QuoteStatus, Vendor } from '@/types/procurement';
import type { QuoteFormValues } from '@/types/project';

interface QuoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote?: Quote;
  project: Project;
  vendors: Vendor[];
  categories: Category[];
  onSubmit: (values: QuoteFormValues) => Promise<void>;
}

export function QuoteFormDialog({
  open,
  onOpenChange,
  quote,
  project,
  vendors,
  categories,
  onSubmit,
}: QuoteFormDialogProps) {
  const [vendorId, setVendorId] = useState('');
  const [notes, setNotes] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [attachment, setAttachment] = useState<AttachmentValue>(createAttachmentValue());
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();

  const locked = quote?.status === 'approved';

  useEffect(() => {
    if (open) {
      setVendorId(quote?.vendorId ?? '');
      setNotes(quote?.notes ?? '');
      setAmountInput(
        quote?.amount !== null && quote?.amount !== undefined ? String(quote.amount) : '',
      );
      setAttachment(createAttachmentValue(quote?.originalQuoteUrl));
      setError(null);
    }
  }, [open, quote, project]);

  const vendorOptions = useMemo(
    () => vendors.map((vendor) => ({ value: vendor.id, label: vendor.name })),
    [vendors],
  );
  const selectedVendor = vendors.find((vendor) => vendor.id === vendorId);
  const vendorCategoryName = categories.find(
    (category) => category.id === selectedVendor?.categoryId,
  )?.name;
  const vendorCategoryHint = selectedVendor
    ? `Kategori pekerjaan mengikuti kategori vendor, mis. ${vendorCategoryName ?? 'kategori vendor'}`
    : 'Kategori pekerjaan mengikuti kategori vendor, mis. Gorden';

  const handleSubmit = async () => {
    if (!vendorId) {
      setError('Vendor wajib dipilih.');
      return;
    }
    const amount = parseRupiahInput(amountInput);
    if (amountInput.trim() && amount === null) {
      setError('Format nilai penawaran tidak dikenali. Gunakan angka Rupiah (mis. 1720000000 atau 1,72 M).');
      return;
    }
    const resolved = resolveAttachment(attachment, quote?.originalQuoteUrl ?? '');
    if (resolved.error) {
      setError(resolved.error);
      return;
    }

    const finalStatus: QuoteStatus =
      quote && !['waiting', 'submitted'].includes(quote.status)
        ? quote.status
        : amount === null
          ? 'waiting'
          : 'submitted';

    try {
      await run(() =>
        onSubmit({
          id: quote?.id,
          vendorId,
          projectId: project.id,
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
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={quote ? 'Edit Penawaran Vendor' : 'Tambah Penawaran Vendor'}
      description={
        <span>
          Proyek: <strong className="font-semibold text-foreground">{project.name}</strong>
        </span>
      }
      headerClassName="text-left sm:text-left"
      onSubmit={() => void handleSubmit()}
      submitting={pending}
      contentClassName="sm:max-w-[40rem]"
    >
      <div className="grid gap-4">
        <FormField
          id="quote-vendor"
          label="Vendor"
          required
        >
          <div className="grid gap-1">
            <OptionSelect
              id="quote-vendor"
              value={vendorId}
              onChange={setVendorId}
              options={vendorOptions}
              placeholder="Pilih vendor"
              disabled={Boolean(quote)}
            />
            <p className="text-xs text-muted-foreground">{vendorCategoryHint}</p>
          </div>
        </FormField>

        <FormField id="quote-amount" label="Nilai penawaran (Rp)">
          <Input
            id="quote-amount"
            inputMode="decimal"
            value={amountInput}
            onChange={(event) => setAmountInput(event.target.value)}
            disabled={locked}
            placeholder="Contoh: 640jt. Kosongkan jika harga belum masuk"
            className="h-11"
          />
        </FormField>

        <FormField id="quote-notes" label="Catatan">
          <Input
            id="quote-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Opsional, mis. varian bahan, instalasi, garansi"
            className="h-11"
          />
        </FormField>

        <FormField id="quote-document-link" label="Dokumen penawaran (opsional)">
          <AttachmentField
            id="quote-document"
            value={attachment}
            onChange={setAttachment}
            existingUrl={quote?.originalQuoteUrl}
            locked={locked}
            linkPlaceholder="Tautan Google Drive"
            linkHint="Tautan dokumen Google Drive"
            variant="stacked"
          />
        </FormField>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </FormDialog>
  );
}