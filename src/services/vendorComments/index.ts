import { procurementApi } from '@/lib/api';
import type { VendorCommentService } from './types';

export const vendorCommentService: VendorCommentService = {
  list: (vendorId) => procurementApi.getVendorComments(vendorId),
  add: (input) => procurementApi.addVendorComment(input),
  remove: (id) => procurementApi.deleteVendorComment(id),
};