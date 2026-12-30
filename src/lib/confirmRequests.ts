import type { ConfirmRequest } from '@/types/confirm';

type Run = () => Promise<void>;

export const confirmRequests = {
  archiveProject: (project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Arsipkan Proyek',
    description: `Proyek "${project}" beserta penawarannya akan dipindahkan ke Arsip. Data tidak dihapus.`,
    confirmLabel: 'Arsipkan Proyek',
    tone: 'warning',
    onConfirm,
  }),

  restoreProject: (project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Pulihkan Proyek',
    description: `Proyek "${project}" akan dikembalikan ke daftar proyek aktif.`,
    confirmLabel: 'Pulihkan Proyek',
    tone: 'primary',
    onConfirm,
  }),

  finishProject: (project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Selesaikan Proyek',
    description: `Proyek "${project}" akan diselesaikan dan tidak dapat diubah sampai diaktifkan kembali.`,
    confirmLabel: 'Selesaikan Proyek',
    tone: 'primary',
    onConfirm,
  }),

  reopenProject: (project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Aktifkan Kembali Proyek',
    description: `Proyek "${project}" akan kembali aktif dan statusnya menjadi Sudah ACC.`,
    confirmLabel: 'Aktifkan Kembali',
    tone: 'warning',
    onConfirm,
  }),

  archivePackage: (category: string, project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Arsipkan Kategori',
    description: `Kategori "${category}" untuk proyek "${project}" akan dipindahkan ke Arsip.`,
    confirmLabel: 'Arsipkan Kategori',
    tone: 'warning',
    onConfirm,
  }),

  archiveQuote: (vendor: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Arsipkan Penawaran',
    description: `Penawaran dari "${vendor}" tetap terlihat di proyek sebagai hanya lihat, tidak masuk Arsip, dan dapat dikembalikan.`,
    confirmLabel: 'Arsipkan Penawaran',
    tone: 'warning',
    onConfirm,
  }),

  restoreQuote: (vendor: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Pulihkan Penawaran',
    description: `Penawaran dari "${vendor}" akan dikembalikan ke daftar penawaran aktif proyek.`,
    confirmLabel: 'Pulihkan Penawaran',
    tone: 'primary',
    onConfirm,
  }),

  deleteQuote: (vendor: string, project: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Hapus Penawaran',
    description: `Penawaran dari "${vendor}" pada proyek "${project}" akan dihapus permanen.`,
    confirmLabel: 'Hapus Penawaran',
    tone: 'danger',
    onConfirm,
  }),

  approveQuote: (
    vendor: string,
    category: string,
    previousWinner: string | null,
    onConfirm: Run,
  ): ConfirmRequest => ({
    title: 'ACC Penawaran',
    description: previousWinner
      ? `Vendor "${vendor}" akan menjadi pemenang kategori "${category}". Vendor "${previousWinner}" berubah menjadi Gugur.`
      : `Vendor "${vendor}" akan menjadi pemenang kategori "${category}". Vendor lain di kategori ini otomatis Gugur.`,
    confirmLabel: 'Setujui (ACC)',
    tone: 'primary',
    onConfirm,
  }),

  cancelApproval: (category: string, onConfirm: Run): ConfirmRequest => ({
    title: 'Batalkan ACC',
    description: `Persetujuan kategori "${category}" akan dibatalkan dan semua vendor di kategori ini kembali Pending.`,
    confirmLabel: 'Batalkan ACC',
    tone: 'warning',
    onConfirm,
  }),
};