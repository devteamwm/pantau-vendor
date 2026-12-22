import { delay } from '@/lib/async';
import type {
  ActivityContext,
  ActivityEntry,
  QuoteReview,
  QuoteReviewState,
  ReviewSnapshot,
} from '@/types/review';
import type { ReviewService } from './types';

const STORAGE_KEY = 'pantau-vendor:reviews:v1';
const LATENCY_MS = 200;

const EMPTY_SNAPSHOT: ReviewSnapshot = { quotes: {}, activity: [] };
const EMPTY_STATE: QuoteReviewState = { onReview: false, revised: false, reviews: [] };

function read(): ReviewSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw
      ? { ...EMPTY_SNAPSHOT, ...(JSON.parse(raw) as Partial<ReviewSnapshot>) }
      : EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

function persist(snapshot: ReviewSnapshot): ReviewSnapshot {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    return snapshot;
  }
  return snapshot;
}

function createActivity(context: ActivityContext, quoteId?: string): ActivityEntry {
  return {
    id: crypto.randomUUID(),
    title: context.title,
    at: new Date().toISOString(),
    actor: context.actor,
    projectId: context.projectId,
    categoryId: context.categoryId,
    quoteId,
  };
}

function patchQuote(
  snapshot: ReviewSnapshot,
  quoteId: string,
  patch: Partial<QuoteReviewState>,
): ReviewSnapshot['quotes'] {
  return {
    ...snapshot.quotes,
    [quoteId]: { ...(snapshot.quotes[quoteId] ?? EMPTY_STATE), ...patch },
  };
}

export const dummyReviewService: ReviewService = {
  async load() {
    await delay(LATENCY_MS);
    return read();
  },

  async submitReview(input) {
    await delay(LATENCY_MS);
    const snapshot = read();
    const current = snapshot.quotes[input.quoteId] ?? EMPTY_STATE;
    const review: QuoteReview = {
      id: crypto.randomUUID(),
      aspect: input.aspect,
      note: input.note,
      createdAt: new Date().toISOString(),
      createdBy: input.actor,
    };
    return persist({
      quotes: patchQuote(snapshot, input.quoteId, {
        onReview: true,
        revised: false,
        reviews: [review, ...current.reviews],
      }),
      activity: [createActivity(input, input.quoteId), ...snapshot.activity],
    });
  },

  async markRevised(input) {
    await delay(LATENCY_MS);
    const snapshot = read();
    return persist({
      quotes: patchQuote(snapshot, input.quoteId, { revised: true }),
      activity: [createActivity(input, input.quoteId), ...snapshot.activity],
    });
  },

  async resetPackage(input) {
    await delay(LATENCY_MS);
    const snapshot = read();
    const quotes = input.quoteIds.reduce<ReviewSnapshot['quotes']>(
      (accumulator, quoteId) => ({
        ...accumulator,
        [quoteId]: {
          ...(accumulator[quoteId] ?? EMPTY_STATE),
          onReview: false,
          revised: false,
        },
      }),
      snapshot.quotes,
    );
    return persist({ quotes, activity: [createActivity(input), ...snapshot.activity] });
  },
};