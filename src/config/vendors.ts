import type { OfferFilter, VendorQuoteTab } from '@/types/vendor';
import type { FilterOption } from './filters';

export const OFFER_FILTER_OPTIONS: FilterOption<OfferFilter>[] = [
  { value: 'all', label: 'Semua penawaran' },
  { value: 'approved', label: 'Ada terpilih' },
  { value: 'ongoing', label: 'Ada berjalan' },
  { value: 'archived', label: 'Ada arsip' },
  { value: 'none', label: 'Belum ada penawaran' },
];

export const VENDOR_QUOTE_TABS: { key: VendorQuoteTab; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'approved', label: 'Terpilih' },
  { key: 'ongoing', label: 'Berjalan' },
  { key: 'archived', label: 'Arsip' },
];

export const VENDOR_STAT_CARDS: { key: VendorQuoteTab; title: string; caption: string }[] = [
  { key: 'all', title: 'Total penawaran', caption: 'di semua proyek' },
  { key: 'approved', title: 'Terpilih', caption: 'penawaran di ACC' },
  { key: 'ongoing', title: 'Berjalan', caption: 'belum diputuskan' },
  { key: 'archived', title: 'Arsip', caption: 'proyek yang diarsipkan' },
];