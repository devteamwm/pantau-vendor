import { useEffect, useState } from 'react';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { OptionSelect } from '@/components/shared/OptionSelect';
import { Textarea } from '@/components/ui/textarea';
import { REVIEW_ASPECT_OPTIONS } from '@/config/review';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { getErrorMessage } from '@/lib/errors';
import type { ReviewFormValues } from '@/types/review';

const EMPTY_VALUES: ReviewFormValues = { aspect: '', note: '' };

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendorName: string;
  onSubmit: (values: ReviewFormValues) => Promise<void>;
}

export function ReviewDialog({ open, onOpenChange, vendorName, onSubmit }: ReviewDialogProps) {
  const [values, setValues] = useState<ReviewFormValues>(EMPTY_VALUES);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setValues(EMPTY_VALUES);
      setError(null);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!values.aspect) {
      setError('Aspek review wajib dipilih.');
      return;
    }
    if (!values.note.trim()) {
      setError('Deskripsi review wajib diisi.');
      return;
    }
    try {
      await run(() => onSubmit({ aspect: values.aspect, note: values.note.trim() }));
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan review.'));
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Review ${vendorName}`}
      description="Pilih aspek dan catat hasil evaluasi vendor."
      submitLabel="Simpan Review"
      onSubmit={() => void handleSubmit()}
      submitting={pending}
    >
      <div className="grid gap-4">
        <FormField id="review-aspect" label="Aspek review" required>
          <OptionSelect
            id="review-aspect"
            value={values.aspect}
            onChange={(aspect) => setValues((previous) => ({ ...previous, aspect }))}
            options={REVIEW_ASPECT_OPTIONS}
            placeholder="Pilih aspek review"
          />
        </FormField>
        <FormField
          id="review-note"
          label="Deskripsi"
          required
          description="Jelaskan hasil review untuk aspek ini."
        >
          <Textarea
            id="review-note"
            rows={4}
            value={values.note}
            onChange={(event) => setValues((previous) => ({ ...previous, note: event.target.value }))}
            placeholder="Contoh: Harga masih di atas pembanding, mohon revisi."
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