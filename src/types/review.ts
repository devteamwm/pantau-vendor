import type { TimelineEvent } from './history';
import type { NotificationKind } from './notification';

export interface QuoteReview {
  id: string;
  aspect: string;
  note: string;
  createdAt: string;
  createdBy: string;
}

export interface QuoteReviewState {
  onReview: boolean;
  revised: boolean;
  reviews: QuoteReview[];
}

export interface ActivityEntry extends TimelineEvent {
  projectId: string;
  categoryId: string;
  quoteId?: string;
  kind?: NotificationKind;
}

export interface ReviewSnapshot {
  quotes: Record<string, QuoteReviewState>;
  activity: ActivityEntry[];
}

export interface ReviewFormValues {
  aspect: string;
  note: string;
}

export interface ActivityContext {
  projectId: string;
  categoryId: string;
  actor: string;
  title: string;
  kind?: NotificationKind;
}

export interface SubmitReviewInput extends ActivityContext, ReviewFormValues {
  quoteId: string;
}

export interface MarkRevisedInput extends ActivityContext {
  quoteId: string;
}

export interface ResetPackageInput extends ActivityContext {
  quoteIds: string[];
}