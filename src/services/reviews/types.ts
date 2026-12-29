import type {
  MarkRevisedInput,
  ResetPackageInput,
  ReviewSnapshot,
  SubmitReviewInput,
} from '@/types/review';

export interface ReviewService {
  load: () => Promise<ReviewSnapshot>;
  submitReview: (input: SubmitReviewInput) => Promise<ReviewSnapshot>;
  markRevised: (input: MarkRevisedInput) => Promise<ReviewSnapshot>;
  resetPackage: (input: ResetPackageInput) => Promise<ReviewSnapshot>;
}