import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CategoryFormDialog } from '@/components/categories/CategoryFormDialog';
import { SELECT_TRIGGER_HEIGHT_CLASS } from '@/components/shared/fieldStyles';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { TextLink } from '@/components/shared/TextLink';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { useDialogState } from '@/hooks/useDialogState';
import { getErrorMessage } from '@/lib/errors';
import { normalizeWhatsAppUrl } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { Category, Vendor } from '@/types/procurement';
import type { VendorFormValues } from '@/types/vendor';

type VendorFormState = Omit<VendorFormValues, 'id'>;

const EMPTY_FORM: VendorFormState = {
  name: '',
  categoryId: '',
  pic: '',
  description: '',
  chatContact: '',
};

function toFormState(vendor?: Vendor): VendorFormState {
  if (!vendor) return EMPTY_FORM;
  const { name, categoryId, pic, description, chatContact } = vendor;
  return { name, categoryId, pic, description, chatContact };
}

interface VendorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor?: Vendor;
  categories: Category[];
  onSubmit: (values: VendorFormValues) => Promise<void>;
  onCreateCategory: (name: string) => Promise<Category>;
}

export function VendorFormDialog({
  open,
  onOpenChange,
  vendor,
  categories,
  onSubmit,
  onCreateCategory,
}: VendorFormDialogProps) {
  const [form, setForm] = useState<VendorFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();
  const categoryDialog = useDialogState<Category>();

  useEffect(() => {
    if (open) {
      setForm(toFormState(vendor));
      setError(null);
    }
  }, [open, vendor]);

  const whatsAppUrl = useMemo(() => normalizeWhatsAppUrl(form.chatContact), [form.chatContact]);

  const updateField = (field: keyof VendorFormState, value: string) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const handleCreateCategory = async (name: string) => {
    const created = await onCreateCategory(name);
    updateField('categoryId', created.id);
  };

  const handleSubmit = async () => {
    const name = form.name.trim();
    if (!name) {
      setError('Nama vendor wajib diisi.');
      return;
    }
    if (!form.categoryId) {
      setError('Kategori vendor wajib dipilih.');
      return;
    }
    try {
      await run(() =>
        onSubmit({
          id: vendor?.id,
          name,
          categoryId: form.categoryId,
          pic: form.pic.trim(),
          description: form.description.trim(),
          chatContact: form.chatContact.trim(),
        }),
      );
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan data vendor.'));
    }
  };

  return (
    <>
      <FormDialog
        open={open && !categoryDialog.open}
        onOpenChange={onOpenChange}
        title={vendor ? 'Edit Vendor' : 'Tambah Vendor'}
        description="Lengkapi profil, kategori, dan informasi kontak vendor."
        onSubmit={() => void handleSubmit()}
        submitting={pending}
        contentClassName="sm:max-w-3xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="vendor-name" label="Nama Vendor" required>
            <Input
              id="vendor-name"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="Contoh: CV Kawan Kita"
              className="h-11"
            />
          </FormField>

          <FormField id="vendor-category" label="Kategori vendor" required>
            <div className="flex">
              <Select
                value={form.categoryId}
                onValueChange={(value) => updateField('categoryId', value)}
              >
                <SelectTrigger
                  id="vendor-category"
                  className={cn(SELECT_TRIGGER_HEIGHT_CLASS, 'w-full min-w-0 flex-1 rounded-r-none')}
                >
                  <SelectValue placeholder="Pilih kategori vendor" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Tambah kategori baru"
                onClick={() => categoryDialog.show()}
                className="size-11 shrink-0 rounded-l-none border-l-0"
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </FormField>

          <FormField id="vendor-pic" label="Kontak / PIC">
            <Input
              id="vendor-pic"
              value={form.pic}
              onChange={(event) => updateField('pic', event.target.value)}
              placeholder="Contoh: Pak Franky"
              className="h-11"
            />
          </FormField>

          <FormField id="vendor-chat" label="Chat vendor (WhatsApp)">
            <Input
              id="vendor-chat"
              value={form.chatContact}
              onChange={(event) => updateField('chatContact', event.target.value)}
              placeholder="081234567890 atau https://wa.me/ ..."
              className="h-11"
            />
            {whatsAppUrl && (
              <TextLink href={whatsAppUrl} showIcon className="text-xs">
                Pratinjau tautan WhatsApp
              </TextLink>
            )}
          </FormField>

          <FormField
            id="vendor-description"
            label="Deskripsi"
            description="Spesialisasi pekerjaan, riwayat kualitas, atau catatan evaluasi vendor."
            className="sm:col-span-2"
          >
            <Textarea
              id="vendor-description"
              rows={3}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Contoh: Spesialis pintu aluminium dan kaca tempered, pengerjaan rapi tepat waktu."
            />
          </FormField>
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </FormDialog>

      <CategoryFormDialog
        open={categoryDialog.open}
        onOpenChange={categoryDialog.setOpen}
        onSubmit={handleCreateCategory}
      />
    </>
  );
}