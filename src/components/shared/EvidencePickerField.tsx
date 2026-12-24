import { useEffect, useMemo, type ChangeEvent } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import { getEvidenceError, isPdfEvidence } from '@/lib/vendorCommentEvidence';

interface EvidencePickerFieldProps {
  id: string;
  files: File[];
  onChange: (files: File[]) => void;
  max: number;
  onError: (message: string) => void;
}

export function EvidencePickerField({ id, files, onChange, max, onError }: EvidencePickerFieldProps) {
  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: isPdfEvidence(file) ? '' : URL.createObjectURL(file),
      })),
    [files],
  );

  useEffect(
    () => () =>
      previews.forEach((preview) => {
        if (preview.url) URL.revokeObjectURL(preview.url);
      }),
    [previews],
  );

  const handleSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    const invalid = selected.map(getEvidenceError).find(Boolean);
    if (invalid) {
      onError(invalid);
      return;
    }
    if (files.length + selected.length > max) {
      onError(`Maksimal ${max} file bukti per ulasan.`);
      return;
    }
    onChange([...files, ...selected]);
  };

  return (
    <div className="grid w-full gap-3">
      {previews.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {previews.map((preview, index) => (
            <li key={`${preview.file.name}-${index}`} className="relative">
              {isPdfEvidence(preview.file) ? (
                <div className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border p-1 text-center">
                  <FileText className="size-6 text-muted-foreground" />
                  <span className="w-full truncate text-[9px]">{preview.file.name}</span>
                </div>
              ) : (
                <img
                  src={preview.url}
                  alt={`Pratinjau foto ${index + 1}`}
                  className="size-20 rounded-lg border object-cover"
                />
              )}
              <button
                type="button"
                aria-label={`Hapus bukti ${index + 1}`}
                onClick={() => onChange(files.filter((_, position) => position !== index))}
                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={`${id}-input`}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
        multiple
        className="sr-only"
        onChange={handleSelect}
      />
      {files.length < max && (
        <label
          htmlFor={`${id}-input`}
          className="flex min-h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/40 px-4 py-3 text-center text-sm text-muted-foreground transition-colors hover:bg-muted"
        >
          <Paperclip className="size-4 shrink-0" />
          <span className="font-medium text-foreground">Pilih file dari perangkat</span>
        </label>
      )}
      <p className="text-xs text-muted-foreground">
        JPG, PNG, WEBP, atau PDF · Maksimal 3 MB per file · {files.length}/{max} file
      </p>
    </div>
  );
}