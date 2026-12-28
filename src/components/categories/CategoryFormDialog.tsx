import { useEffect, useState } from 'react';
import { FormDialog } from '@/components/shared/FormDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { getErrorMessage } from '@/lib/errors';
import type { CategorySummary } from '@/types/procurement';

const REQUIRED_MESSAGE = 'Nama kategori wajib diisi.';

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: CategorySummary;
  onSubmit: (name: string) => Promise<void>;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSubmit,
}: CategoryFormDialogProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setName(category?.name ?? '');
      setError(null);
    }
  }, [open, category]);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(REQUIRED_MESSAGE);
      return;
    }
    try {
      await run(() => onSubmit(trimmed));
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan kategori.'));
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={category ? 'Edit Kategori Vendor' : 'Tambah Kategori Vendor'}
      description="Atur kategori yang digunakan untuk mengelompokkan vendor."
      onSubmit={() => void handleSubmit()}
      submitting={pending}
    >
      <Label htmlFor="category-name">
        Nama kategori <span aria-hidden="true">*</span>
      </Label>
      <Input
        id="category-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Contoh: Fasad, Signage, MEP"
        aria-invalid={Boolean(error)}
        className="h-11"
      />
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </FormDialog>
  );
}