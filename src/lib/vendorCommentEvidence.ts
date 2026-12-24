import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from '@/config/images';
import { getImageError } from '@/lib/images';

export function isPdfEvidence(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    (!ALLOWED_IMAGE_TYPES.has(file.type) && file.name.toLowerCase().endsWith('.pdf'))
  );
}

export function getEvidenceError(file: File): string | null {
  if (isPdfEvidence(file)) {
    if (file.size === 0) return 'File bukti kosong.';
    if (file.size > MAX_IMAGE_SIZE_BYTES) return 'Ukuran file maksimal 3 MB.';
    return null;
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Format bukti tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.';
  }
  return getImageError(file);
}
