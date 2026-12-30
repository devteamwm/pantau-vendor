import type { StatusBadgeTone } from '@/components/shared/StatusBadge';
import type { AckStatus } from '@/types/ack';
import type { QuoteStatus } from '@/types/procurement';
import type { ProjectFilters, ProjectStatusFilter, QuoteStage } from '@/types/project';
import { ALL_FILTER_VALUE, type FilterOption } from './filters';
import { QUOTE_STATUS_LABELS } from './quote';

interface BadgeStyle {
  label: string;
  tone: StatusBadgeTone;
}

export const PROJECTS_DESCRIPTION =
  'Daftarkan proyek ekspansi klinik, bandingkan penawaran vendor, dan pantau persetujuannya.';

export const REVISED_LABEL = 'Sudah direvisi';

export const ACK_STATUS_STYLES: Record<AckStatus, BadgeStyle> = {
  approved: { label: 'Sudah ACC', tone: 'approved' },
  partial: { label: 'Sebagian ACC', tone: 'ongoing' },
  pending: { label: 'Belum ACC', tone: 'archived' },
  finished: { label: 'Selesai', tone: 'finished' },
};

export const QUOTE_STAGE_STYLES: Record<QuoteStage, BadgeStyle> = {
  pending: { label: 'Pending', tone: 'archived' },
  on_review: { label: 'On Review', tone: 'ongoing' },
  approved: { label: 'ACC', tone: 'approved' },
  rejected: { label: 'Gugur', tone: 'rejected' },
};

export const QUOTE_STAGE_CARDS: { stage: QuoteStage; title: string; caption: string }[] = [
  { stage: 'pending', title: 'Pending', caption: 'menunggu direview' },
  { stage: 'on_review', title: 'On Review', caption: 'sedang ditindaklanjuti' },
  { stage: 'approved', title: 'ACC', caption: 'sudah disetujui' },
  { stage: 'rejected', title: 'Gugur', caption: 'tidak terpilih' },
];

export const PROJECT_STATUS_OPTIONS: FilterOption<ProjectStatusFilter>[] = [
  { value: ALL_FILTER_VALUE, label: 'Semua status' },
  { value: 'approved', label: 'Sudah ACC' },
  { value: 'partial', label: 'Sebagian ACC' },
  { value: 'pending', label: 'Belum ACC' },
  { value: 'finished', label: 'Selesai' },
];

export const INITIAL_PROJECT_FILTERS: ProjectFilters = {
  query: '',
  status: ALL_FILTER_VALUE,
  categoryId: ALL_FILTER_VALUE,
  vendorId: ALL_FILTER_VALUE,
};

const PROGRESS_STATUSES: QuoteStatus[] = ['submitted', 'waiting', 'negotiating'];

export const QUOTE_PROGRESS_OPTIONS: FilterOption<QuoteStatus>[] = PROGRESS_STATUSES.map(
  (value) => ({ value, label: QUOTE_STATUS_LABELS[value] }),
);