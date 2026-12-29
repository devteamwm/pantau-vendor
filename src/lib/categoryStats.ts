import type { CategoryStats } from '@/types/category';
import type { VendorListItem } from '@/types/vendor';

export function buildCategoryStats(items: VendorListItem[]): CategoryStats {
  return {
    vendors: items.length,
    chosen: items.filter((item) => item.approvedCount > 0).length,
    ongoing: items.reduce((total, item) => total + item.ongoingCount, 0),
    unused: items.filter((item) => !item.hasQuotes).length,
  };
}