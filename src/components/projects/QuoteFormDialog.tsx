import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AmountField } from '@/components/shared/AmountField';
import { AttachmentField } from '@/components/shared/AttachmentField';
import { LOCKED_SELECT_CLASS } from '@/components/shared/fieldStyles';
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

const ignoreChange = () => undefined;

interface QuoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote?: Quote;
  project: Project;
  defaultCategoryId?: string;
  vendors: Vendor[];
  categories: Category[];
  onCreateVendor: (values: VendorFormValues) => Promise<Vendor>;
  onCreateCategory: (name: string) => Promise<Category>;
  onSubmit: (values: QuoteFormValues) => Promise<void>;
}

export function QuoteFormDialog({
  open,
  onOpenChange,
  quote,
  project,
  defaultCategoryId,
  vendors,
  categories,
  onCreateVendor,
  onCreateCategory,
  onSubmit,
}: QuoteFormDialogProps) {
  const [vendorId, setVendorId] = useState('');
  const [categoryId, setCategoryId] = useState('');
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
      setCategoryId(
        quote?.categoryId ??
          vendors.find((vendor) => vendor.id === quote?.vendorId)?.categoryId ??
          defaultCategoryId ??
          '',
      );
      setStatus(quote?.status ?? '');
      setNotes(quote?.notes ?? '');
      setAmountInput(
        quote?.amount !== null && quote?.amount !== undefined ? String(quote.amount) : '',
      );
      setAttachment(createAttachmentValue(quote?.originalQuoteUrl));
      setError(null);
    }
  }, [open, quote, vendors, defaultCategoryId]);

  const vendorOptions = useMemo(
    () =>
      vendors
        .filter((vendor) => vendor.categoryId === categoryId)
        .map((vendor) => ({ value: vendor.id, label: vendor.name })),
    [vendors, categoryId],
  );
  const categoryOptions = useMemo(
    () => categories.map((category) => ({ value: category.id, label: category.name })),
    [categories],
  );

  const handleCreateVendor = async (values: VendorFormValues) => {
    const vendor = await onCreateVendor(values);
    setCategoryId(vendor.categoryId);
    setVendorId(vendor.id);
  };

  const handleSubmit = async () => {
    if (!categoryId) {
      setError('Kategori vendor wajib dipilih.');
      return;
    }
    if (!vendorId) {
      setError('Vendor wajib dipilih.');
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

    try {
      await run(() =>
        onSubmit({
          id: quote?.id,
          vendorId,
          projectId: project.id,
          categoryId,
          status: quote && decided ? quote.status : (status as QuoteStatus),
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
        description={`Atur detail penawaran untuk proyek ${project.name}.`}
        onSubmit={() => void handleSubmit()}
        submitting={pending}
        contentClassName="bg-card sm:max-w-3xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="quote-category" label="Kategori Vendor" required>
            <OptionSelect
              id="quote-category"
              value={categoryId}
              onChange={(value) => {
                setCategoryId(value);
                setVendorId('');
              }}
              options={categoryOptions}
              placeholder="Pilih kategori vendor"
              disabled={Boolean(quote)}
              className={quote ? LOCKED_SELECT_CLASS : undefined}
              searchable
            />
          </FormField>

          <FormField id="quote-vendor" label="Vendor" required>
            <div className="flex">
              <OptionSelect
                id="quote-vendor"
                value={vendorId}
                onChange={setVendorId}
                options={vendorOptions}
                placeholder="Pilih vendor"
                disabled={Boolean(quote) || !categoryId}
                className={cn('min-w-0 flex-1', quote ? LOCKED_SELECT_CLASS : 'rounded-r-none')}
                searchable
              />
              {!quote && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Tambah vendor baru"
                  onClick={() => vendorDialog.show()}
                  className="size-11 shrink-0 rounded-l-none border-l-0 bg-card hover:bg-card"
                >
                  <Plus className="size-4" />
                </Button>
              )}
            </div>
          </FormField>

          <FormField id="quote-status" label="Status penawaran" required>
            {quote && decided ? (
              <OptionSelect
                id="quote-status"
                value={quote.status}
                onChange={ignoreChange}
                options={[{ value: quote.status, label: QUOTE_STATUS_LABELS[quote.status] }]}
                placeholder="Status penawaran"
                disabled
                className={LOCKED_SELECT_CLASS}
              />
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
              placeholder="Mis. termasuk biaya instalasi"
              className="h-11"
            />
          </FormField>

          <FormField
            id="quote-amount"
            label="Nilai penawaran"
            required={needsAmount}
            description="Boleh dikosongkan jika masih menunggu harga."
            className="sm:col-span-2"
          >
            <AmountField
              id="quote-amount"
              value={amountInput}
              onChange={setAmountInput}
            />
          </FormField>

          <FormField
            id="quote-document-link"
            label="Dokumen penawaran asli"
            optional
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