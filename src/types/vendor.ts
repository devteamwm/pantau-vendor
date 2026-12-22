import type { Quote, Vendor } from './procurement';

export type OfferFilter = 'all' | 'approved' | 'ongoing' | 'archived' | 'none';

export type VendorQuoteTab = 'all' | 'approved' | 'ongoing' | 'archived';

export type QuoteCounts = Record<VendorQuoteTab, number>;

export interface VendorFormValues {
  id?: string;
  name: string;
  categoryId: string;
  pic: string;
  description: string;
  chatContact: string;
}

export interface VendorFilters {
  query: string;
  categoryId: string;
  offer: OfferFilter;
}

export interface VendorListItem {
  vendor: Vendor;
  categoryName: string;
  approvedCount: number;
  ongoingCount: number;
  archivedCount: number;
  hasQuotes: boolean;
}

export interface VendorQuoteRow {
  quote: Quote;
  projectName: string;
  categoryName: string;
  archived: boolean;
  ongoing: boolean;
}