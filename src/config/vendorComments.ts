import type { VendorAssessment, VendorRating } from '@/types/vendorComment';

export const MAX_COMMENT_FILES = 5;
export const VENDOR_RATINGS: VendorRating[] = [1, 2, 3, 4, 5];

export function getVendorRating(assessment: VendorAssessment): VendorRating {
  if (assessment === 'good') return 5;
  if (assessment === 'bad') return 1;
  return assessment;
}
