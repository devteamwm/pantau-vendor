import { useCallback, useEffect, useRef, useState } from 'react';
import { reviewService } from '@/services/reviews';
import type {
  MarkRevisedInput,
  ResetPackageInput,
  ReviewSnapshot,
  SubmitReviewInput,
} from '@/types/review';

const REVIEW_REFRESH_INTERVAL_MS = 10_000;

export function useQuoteReviews(enabled = true) {
  const [snapshot, setSnapshot] = useState<ReviewSnapshot>({ quotes: {}, activity: [] });
  const [error, setError] = useState<string | null>(null);
  const requestInFlight = useRef(false);
  const snapshotVersion = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setSnapshot({ quotes: {}, activity: [] });
      setError(null);
      return;
    }

    let active = true;
    const load = async () => {
      if (requestInFlight.current) return;
      requestInFlight.current = true;
      const versionAtStart = snapshotVersion.current;
      try {
        const nextSnapshot = await reviewService.load();
        if (active && versionAtStart === snapshotVersion.current) {
          setSnapshot(nextSnapshot);
          setError(null);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Gagal memuat status review penawaran.',
          );
        }
      } finally {
        requestInFlight.current = false;
      }
    };

    const refreshVisiblePage = () => {
      if (document.visibilityState === 'visible') void load();
    };
    void load();
    const intervalId = window.setInterval(refreshVisiblePage, REVIEW_REFRESH_INTERVAL_MS);
    window.addEventListener('focus', refreshVisiblePage);
    document.addEventListener('visibilitychange', refreshVisiblePage);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshVisiblePage);
      document.removeEventListener('visibilitychange', refreshVisiblePage);
    };
  }, [enabled]);

  const submitReview = useCallback(async (input: SubmitReviewInput) => {
    const nextSnapshot = await reviewService.submitReview(input);
    snapshotVersion.current += 1;
    setSnapshot(nextSnapshot);
    setError(null);
  }, []);

  const markRevised = useCallback(async (input: MarkRevisedInput) => {
    const nextSnapshot = await reviewService.markRevised(input);
    snapshotVersion.current += 1;
    setSnapshot(nextSnapshot);
    setError(null);
  }, []);

  const resetPackage = useCallback(async (input: ResetPackageInput) => {
    const nextSnapshot = await reviewService.resetPackage(input);
    snapshotVersion.current += 1;
    setSnapshot(nextSnapshot);
    setError(null);
  }, []);

  return { snapshot, error, submitReview, markRevised, resetPackage };
}