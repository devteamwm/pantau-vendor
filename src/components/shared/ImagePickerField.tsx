import { useEffect, useMemo, type ChangeEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { IMAGE_ACCEPT, IMAGE_HINT } from '@/config/images';
import { getImageError } from '@/lib/images';

interface ImagePickerFieldProps {
  id: string;
  files: File[];
  onChange: (files: File[]) => void;
  max: number;
  onError: (message: string) => void;
}

export function ImagePickerField({ id, files, onChange, max, onError }: ImagePickerFieldProps) {
  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(
    () => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)),
    [previews],
  );

  const handleSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    const invalid = selected.map(getImageError).find(Boolean);
    if (invalid) {
      onError(invalid);
      return;
    }
    if (files.length + selected.length > max) {
      onError(`Maksimal ${max} foto per ulasan.`);
      return;
    }
    onChange([...files, ...selected]);
  };

  return (
    <div className="grid gap-2">
      <ul className="flex flex-wrap gap-2">
        {previews.map((preview, index) => (
          <li key={`${preview.file.name}-${index}`} className="relative">
            <img
              src={preview.url}
              alt={`Pratinjau foto ${index + 1}`}
              className="size-20 rounded-lg border object-cover"
            />
            <button
              type="button"
              aria-label={`Hapus foto ${index + 1}`}
              onClick={() => onChange(files.filter((_, position) => position !== index))}
              className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
        {files.length < max && (
          <li>
            <label
              htmlFor={`${id}-input`}
              className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-[10px] text-muted-foreground hover:bg-muted"
            >
              <ImagePlus className="size-4" />
              Tambah foto
            </label>
          </li>
        )}
      </ul>
      <input
        id={`${id}-input`}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        className="sr-only"
        onChange={handleSelect}
      />
      <p className="text-xs text-muted-foreground">
        {IMAGE_HINT} · {files.length}/{max} foto
      </p>
    </div>
  );
}