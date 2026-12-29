import { REVIEW_ASPECT_OPTIONS } from '@/config/review';

export function getReviewAspectLabel(aspect: string): string {
  return REVIEW_ASPECT_OPTIONS.find((option) => option.value === aspect)?.label ?? aspect;
}