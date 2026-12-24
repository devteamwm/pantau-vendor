import { formatNumericDateId } from '@/lib/formatters';
import { formatActor } from '@/lib/user';

interface ArchiveBannerProps {
  subject: 'Proyek' | 'Kategori';
  archivedAt: string | null;
  archivedBy: string | null;
  userNamesByEmail: Record<string, string>;
}

export function ArchiveBanner({
  subject,
  archivedAt,
  archivedBy,
  userNamesByEmail,
}: ArchiveBannerProps) {
  return (
    <div role="note" className="rounded-lg border bg-muted px-4 py-2.5 text-xs">
      <strong className="font-semibold text-primary">{subject} ini diarsipkan</strong> pada{' '}
      {formatNumericDateId(archivedAt)} oleh {formatActor(archivedBy, userNamesByEmail)}. Data tidak dihapus dan
      hanya bisa dilihat.
    </div>
  );
}