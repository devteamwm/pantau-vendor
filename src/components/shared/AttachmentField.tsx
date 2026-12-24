import { useRef } from 'react';
import { ExternalLink, Link2, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ATTACHMENT_ACCEPT, ATTACHMENT_HINT } from '@/config/attachments';
import { describeAttachmentUrl, formatFileSize } from '@/lib/attachments';
import { sanitizeExternalUrl } from '@/lib/formatters';
import type { AttachmentMode, AttachmentValue } from '@/types/attachment';

interface AttachmentFieldProps {
  id: string;
  value: AttachmentValue;
  onChange: (value: AttachmentValue) => void;
  existingUrl?: string;
  locked?: boolean;
  linkPlaceholder: string;
  linkHint: string;
  variant?: 'tabs' | 'stacked';
}

export function AttachmentField({
  id,
  value,
  onChange,
  existingUrl = '',
  locked = false,
  linkPlaceholder,
  linkHint,
  variant = 'tabs',
}: AttachmentFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!value.replace && existingUrl) {
    const { title, subtitle } = describeAttachmentUrl(existingUrl);
    const safeUrl = sanitizeExternalUrl(existingUrl);

    return (
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            {safeUrl && (
              <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3" />
                  Lihat
                </a>
              </Button>
            )}
            {!locked && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onChange({ ...value, replace: true, link: '', file: null })}
                className="h-8 gap-1.5 text-xs"
              >
                <RefreshCw className="size-3" />
                Ganti
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {locked
            ? 'Dokumen dikunci karena penawaran sudah di-ACC.'
            : 'Tekan Ganti untuk memakai tautan atau file lain.'}
        </p>
      </div>
    );
  }

  if (variant === 'stacked') {
    return (
      <div className="grid gap-2">
        <Input
          id={`${id}-link`}
          value={value.link}
          onChange={(event) => {
            onChange({ ...value, mode: 'link', link: event.target.value, file: null });
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
          placeholder={linkPlaceholder}
          className="h-11"
        />
        <Input
          ref={fileInputRef}
          id={`${id}-file`}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          className="h-10 py-1.5"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            onChange({
              ...value,
              mode: file ? 'upload' : 'link',
              link: file ? '' : value.link,
              file,
            });
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Tabs
        value={value.mode}
        onValueChange={(mode) => onChange({ ...value, mode: mode as AttachmentMode })}
      >
        <TabsList className="grid h-11 w-full grid-cols-2">
          <TabsTrigger value="link" className="gap-1.5 text-xs">
            <Link2 className="size-3.5" />
            Pakai tautan
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-1.5 text-xs">
            <Upload className="size-3.5" />
            Upload file
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {value.mode === 'link' ? (
        <>
          <Input
            id={`${id}-link`}
            value={value.link}
            onChange={(event) => onChange({ ...value, link: event.target.value })}
            placeholder={linkPlaceholder}
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">{linkHint}</p>
        </>
      ) : (
        <>
          <label
            htmlFor={`${id}-file`}
            className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-center text-sm hover:bg-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-muted">
              <Upload className="size-4" />
            </span>
            {value.file ? (
              <span className="font-medium">
                {value.file.name} · {formatFileSize(value.file.size)}
              </span>
            ) : (
              <span>Pilih file dari perangkat</span>
            )}
          </label>
          <input
            id={`${id}-file`}
            type="file"
            accept={ATTACHMENT_ACCEPT}
            className="sr-only"
            onChange={(event) => onChange({ ...value, file: event.target.files?.[0] ?? null })}
          />
          <p className="text-xs text-muted-foreground">{ATTACHMENT_HINT}</p>
        </>
      )}
    </div>
  );
}