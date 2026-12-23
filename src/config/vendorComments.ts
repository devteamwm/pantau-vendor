import type { StatusBadgeTone } from '@/components/shared/StatusBadge';
import type { VendorAssessment } from '@/types/vendorComment';
import type { FilterOption } from './filters';

export const MAX_COMMENT_IMAGES = 5;

export const ASSESSMENT_OPTIONS: FilterOption<VendorAssessment>[] = [
  { value: 'good', label: 'Bagus' },
  { value: 'bad', label: 'Kurang bagus' },
];

export const ASSESSMENT_TONES: Record<VendorAssessment, StatusBadgeTone> = {
  good: 'approved',
  bad: 'rejected',
};

export const ASSESSMENT_LABELS: Record<VendorAssessment, string> = {
  good: 'Bagus',
  bad: 'Kurang bagus',
};