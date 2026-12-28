import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { EvidencePickerField } from '@/components/shared/EvidencePickerField';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { Textarea } from '@/components/ui/textarea';
import { MAX_COMMENT_FILES, VENDOR_RATINGS } from '@/config/vendorComments';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { getErrorMessage } from '@/lib/errors';
import type { VendorCommentFormValues, VendorRating } from '@/types/vendorComment';

interface FormState {
  assessment: VendorRating | '';
  text: string;
  files: File[];
}

const EMPTY_FORM: FormState = { assessment: '', text: '', files: [] };

interface VendorCommentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: VendorCommentFormValues) => Promise<void>;
}

export function VendorCommentFormDialog({
  open,
  onOpenChange,
  onSubmit,
}: VendorCommentFormDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setError(null);
    }
  }, [open]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async () => {
    const text = form.text.trim();
    const assessment = form.assessment;
    if (assessment === '') {
      setError('Penilaian wajib dipilih.');
      return;
    }
    if (!text) {
      setError('Komentar wajib diisi.');
      return;
    }
    try {
      await run(() => onSubmit({ assessment, text, files: form.files }));
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan ulasan.'));
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tambah Ulasan Vendor"
      description="Berikan penilaian dan catatan pengalaman kerja dengan vendor."
      submitLabel="Simpan Ulasan"
      onSubmit={() => void handleSubmit()}
      submitting={pending}
    >
      <div className="grid gap-4">
        <FormField id="comment-assessment" label="Penilaian pekerjaan" required>
          <div
            role="group"
            aria-label="Penilaian pekerjaan, 1 sampai 5 bintang"
            className="flex items-center gap-1"
          >
            {VENDOR_RATINGS.map((rating) => (
              <button
                key={rating}
                type="button"
                aria-pressed={form.assessment === rating}
                aria-label={`${rating} dari 5 bintang`}
                onClick={() => update('assessment', rating)}
                className="rounded-md p-1 text-amber-500 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className="size-7"
                  fill={form.assessment !== '' && rating <= form.assessment ? 'currentColor' : 'none'}
                />
              </button>
            ))}
            <span className="ml-2 text-sm text-muted-foreground">
              {form.assessment ? `${form.assessment}/5` : 'Pilih 1–5'}
            </span>
          </div>
        </FormField>

        <FormField
          id="comment-text"
          label="Komentar"
          required
          description="Ceritakan kualitas, ketepatan waktu, atau catatan hasil pekerjaan vendor."
        >
          <Textarea
            id="comment-text"
            rows={4}
            value={form.text}
            onChange={(event) => update('text', event.target.value)}
            placeholder="Contoh: Pemasangan rapi dan selesai tepat waktu."
          />
        </FormField>

        <FormField id="comment-images" label="Bukti (foto atau PDF, opsional)">
          <EvidencePickerField
            id="comment-images"
            files={form.files}
            onChange={(files) => update('files', files)}
            max={MAX_COMMENT_FILES}
            onError={setError}
          />
        </FormField>

        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </FormDialog>
  );
}