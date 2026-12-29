import { procurementApi } from '@/lib/api';
import type { ReviewService } from './types';

export const reviewService: ReviewService = {
  load: procurementApi.getReviewSnapshot,
  submitReview: procurementApi.submitQuoteReview,
  markRevised: procurementApi.markQuoteRevised,
  resetPackage: procurementApi.resetReviewPackage,
};