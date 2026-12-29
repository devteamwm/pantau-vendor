import type { Quote } from '@/types/procurement';
import type { QuoteStage } from '@/types/project';
import type { QuoteReviewState } from '@/types/review';

export function compareQuotes(a: Quote, b: Quote): number {
  const aApproved = a.status === 'approved';
  const bApproved = b.status === 'approved';
  if (aApproved !== bApproved) return aApproved ? -1 : 1;
  if (a.amount !== null && b.amount !== null) return a.amount - b.amount;
  if (a.amount !== null) return -1;
  if (b.amount !== null) return 1;
  return a.createdAt.localeCompare(b.createdAt);
}

export function getQuoteStage(quote: Quote, state?: QuoteReviewState): QuoteStage {
  if (quote.status === 'approved') return 'approved';
  if (quote.status === 'rejected') return 'rejected';
  return state?.onReview ? 'on_review' : 'pending';
}

export function mergeQuotes(...lists: (Quote[] | null)[]): Quote[] {
  const merged = new Map<string, Quote>();
  lists.forEach((list) => list?.forEach((quote) => merged.set(quote.id, quote)));
  return [...merged.values()];
}