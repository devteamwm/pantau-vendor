import { useCallback, useState } from 'react';

export function useAsyncAction() {
  const [pending, setPending] = useState(false);

  const run = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    setPending(true);
    try {
      return await action();
    } finally {
      setPending(false);
    }
  }, []);

  return { pending, run };
}