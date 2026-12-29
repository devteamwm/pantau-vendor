import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  MAX_ATTACHMENT_SIZE_BYTES,
} from '@/config/attachments';
import { sanitizeExternalUrl } from '@/lib/formatters';
import type { AttachmentResolution, AttachmentValue } from '@/types/attachment';

export function createAttachmentValue(existingUrl = ''): AttachmentValue {
  return { mode: 'link', link: '', file: null, replace: !existingUrl };
}

export function formatFileSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAttachmentError(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(extension)) {
    return 'Format file tidak didukung. Gunakan PDF, Office, CSV, JPG, atau PNG.';
  }
  if (file.size === 0) return 'File kosong tidak dapat di-upload.';
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) return 'Ukuran file maksimal 3 MB.';
  return null;
}

export function resolveAttachment(
  value: AttachmentValue,
  existingUrl: string,
): AttachmentResolution {
  if (!value.replace) return { url: existingUrl };

  if (value.mode === 'upload') {
    if (!value.file) return { url: '', error: 'Pilih file yang akan di-upload.' };
    const error = getAttachmentError(value.file);
    return error ? { url: '', error } : { url: '', file: value.file };
  }

  const trimmed = value.link.trim();
  if (!trimmed) return { url: '' };
  const sanitized = sanitizeExternalUrl(trimmed);
  return sanitized
    ? { url: sanitized }
    : { url: '', error: 'Tautan harus berupa URL valid (https://...).' };
}

export function describeAttachmentUrl(url: string): { title: string; subtitle: string } {
  const safeUrl = sanitizeExternalUrl(url);
  const parsed = safeUrl ? new URL(safeUrl) : null;
  const host = parsed?.hostname ?? '';

  let title = 'Tautan dokumen';
  if (host.includes('docs.google.com')) {
    title = parsed?.pathname.includes('spreadsheets') ? 'Google Sheets' : 'Google Dokumen';
  } else if (host.includes('drive.google.com')) {
    title = 'Berkas Google Drive';
  }

  return { title, subtitle: url.replace(/^https?:\/\//, '') };
}