import { useCallback, useEffect, useState } from 'react';
import { reviewService } from '@/services/reviews';
import type {
  MarkRevisedInput,
  ResetPackageInput,
  ReviewSnapshot,
  SubmitReviewInput,
} from '@/types/review';

export function useQuoteReviews() {
  const [snapshot, setSnapshot] = useState<ReviewSnapshot>({ quotes: {}, activity: [] });

  useEffect(() => {
    void reviewService.load().then(setSnapshot);
  }, []);

  const submitReview = useCallback(async (input: SubmitReviewInput) => {
    setSnapshot(await reviewService.submitReview(input));
  }, []);

  const markRevised = useCallback(async (input: MarkRevisedInput) => {
    setSnapshot(await reviewService.markRevised(input));
  }, []);

  const resetPackage = useCallback(async (input: ResetPackageInput) => {
    setSnapshot(await reviewService.resetPackage(input));
  }, []);

  return { snapshot, submitReview, markRevised, resetPackage };
}