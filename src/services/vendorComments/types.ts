import type { VendorComment, VendorCommentInput } from '@/types/vendorComment';

export interface VendorCommentService {
  list: (vendorId: string) => Promise<VendorComment[]>;
  add: (input: VendorCommentInput) => Promise<VendorComment>;
  remove: (id: string) => Promise<boolean>;
}