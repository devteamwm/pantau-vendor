import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';
import { vendorCommentService } from '@/services/vendorComments';
import type { VendorComment, VendorCommentFormValues } from '@/types/vendorComment';

export function useVendorComments(vendorId: string, createdBy: string) {
  const [comments, setComments] = useState<VendorComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setComments(await vendorCommentService.list(vendorId));
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat ulasan vendor.'));
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = useCallback(
    async (values: VendorCommentFormValues) => {
      const created = await vendorCommentService.add({ ...values, vendorId, createdBy });
      setComments((previous) => [created, ...previous]);
    },
    [vendorId, createdBy],
  );

  const remove = useCallback(async (id: string) => {
    const storageCleaned = await vendorCommentService.remove(id);
    setComments((previous) => previous.filter((comment) => comment.id !== id));
    return storageCleaned;
  }, []);

  return { comments, loading, error, reload: load, add, remove };
}