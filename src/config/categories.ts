import type { CategoryStatKey } from '@/types/category';
import type { VendorFilters } from '@/types/vendor';
import { ALL_FILTER_VALUE } from './filters';

export const INITIAL_CATEGORY_VENDOR_FILTERS: VendorFilters = {
  query: '',
  categoryId: ALL_FILTER_VALUE,
  offer: ALL_FILTER_VALUE,
};

export const CATEGORY_STAT_CARDS: { key: CategoryStatKey; title: string; caption: string }[] = [
  { key: 'vendors', title: 'Vendor terdaftar', caption: 'di kategori ini' },
  { key: 'chosen', title: 'Pernah terpilih', caption: 'vendor dengan penawaran di-ACC' },
  { key: 'ongoing', title: 'Berjalan', caption: 'penawaran belum diputuskan' },
  { key: 'unused', title: 'Belum dipakai', caption: 'vendor tanpa penawaran' },
];