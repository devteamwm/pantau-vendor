import { useEffect, useState } from 'react';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { ImagePickerField } from '@/components/shared/ImagePickerField';
import { OptionSelect } from '@/components/shared/OptionSelect';
import { Textarea } from '@/components/ui/textarea';
import { ASSESSMENT_OPTIONS, MAX_COMMENT_IMAGES } from '@/config/vendorComments';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { getErrorMessage } from '@/lib/errors';
import type { VendorAssessment, VendorCommentFormValues } from '@/types/vendorComment';

interface FormState {
  assessment: VendorAssessment | '';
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
    if (!form.assessment) {
      setError('Penilaian wajib dipilih.');
      return;
    }
    if (!text) {
      setError('Komentar wajib diisi.');
      return;
    }
    try {
      await run(() => onSubmit({ assessment: form.assessment as VendorAssessment, text, files: form.files }));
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
      submitLabel="Simpan Ulasan"
      onSubmit={() => void handleSubmit()}
      submitting={pending}
    >
      <div className="grid gap-4">
        <FormField id="comment-assessment" label="Penilaian pekerjaan" required>
          <OptionSelect
            id="comment-assessment"
            value={form.assessment}
            onChange={(value) => update('assessment', value as VendorAssessment)}
            options={ASSESSMENT_OPTIONS}
            placeholder="Pilih penilaian"
          />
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

        <FormField id="comment-images" label="Foto bukti (opsional)">
          <ImagePickerField
            id="comment-images"
            files={form.files}
            onChange={(files) => update('files', files)}
            max={MAX_COMMENT_IMAGES}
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