import type { AckStatus } from './ack';
import type { Category, Project, Quote, QuoteStatus, Vendor } from './procurement';
import type { ReviewFormValues } from './review';
import type { VendorFormValues } from './vendor';

export type QuoteStage = 'pending' | 'on_review' | 'approved' | 'rejected';

export type QuoteStageCounts = Record<QuoteStage, number>;

export type ProjectStatusFilter = 'all' | AckStatus;

export interface QuoteRow {
  quote: Quote;
  vendor: Vendor | undefined;
  stage: QuoteStage;
  revised: boolean;
  vendorArchived: boolean;
}

export interface ProjectPackage {
  key: string;
  projectId: string;
  categoryId: string;
  categoryName: string;
  vendorCount: number;
  rows: QuoteRow[];
  approvedRow: QuoteRow | null;
  archived: boolean;
}

export interface ProjectListItem {
  project: Project;
  ready: boolean;
  packageCount: number;
  approvedCount: number;
  status: AckStatus;
  categoryIds: Set<string>;
  vendorIds: Set<string>;
}

export interface ProjectFilters {
  query: string;
  status: ProjectStatusFilter;
  categoryId: string;
  vendorId: string;
}

export interface ProjectFormValues {
  id?: string;
  name: string;
  comparisonSheetUrl: string;
  attachment?: File;
}

export interface QuoteFormValues {
  id?: string;
  vendorId: string;
  projectId: string;
  categoryId: string;
  amount: number | null;
  status: QuoteStatus;
  notes: string;
  originalQuoteUrl: string;
  attachment?: File;
}

export interface HistorySource {
  quotes: Quote[] | null;
  loading: boolean;
  error: string | null;
  load: () => void;
}

export interface QuoteRowHandlers {
  onViewVendor: (row: QuoteRow) => void;
  onEdit: (row: QuoteRow) => void;
  onDelete: (row: QuoteRow) => void;
  onArchive: (row: QuoteRow) => void;
  onRestore: (row: QuoteRow) => void;
  onReview: (row: QuoteRow) => void;
  onApprove: (row: QuoteRow) => void;
  onCancelApproval: (row: QuoteRow) => void;
}

export interface ProjectDetailActions {
  saveProject: (values: ProjectFormValues) => Promise<void>;
  saveQuote: (values: QuoteFormValues) => Promise<void>;
  createVendor: (values: VendorFormValues) => Promise<Vendor>;
  createCategory: (name: string) => Promise<Category>;
  deleteQuote: (quoteId: string) => Promise<void>;
  archiveQuote: (quoteId: string) => Promise<void>;
  restoreQuote: (quoteId: string) => Promise<void>;
  archivePackage: (projectId: string, categoryId: string) => Promise<void>;
  archiveProject: (projectId: string) => Promise<void>;
  restoreProject: (projectId: string) => Promise<void>;
  finishProject: (projectId: string) => Promise<void>;
  reopenProject: (projectId: string) => Promise<void>;
  approveQuote: (quoteId: string) => Promise<void>;
  cancelApproval: (projectId: string, categoryId: string, quoteIds: string[]) => Promise<void>;
  submitReview: (row: QuoteRow, values: ReviewFormValues) => Promise<void>;
}