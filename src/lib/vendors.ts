import { ALL_FILTER_VALUE } from '@/config/filters';
import { ONGOING_STATUSES } from '@/config/quote';
import { groupBy } from '@/lib/collections';
import { normalizeText } from '@/lib/formatters';
import type {
  Category,
  Project,
  Quote,
  Vendor,
  VendorHistorySummary,
} from '@/types/procurement';
import type {
  OfferFilter,
  QuoteCounts,
  VendorFilters,
  VendorListItem,
  VendorQuoteRow,
  VendorQuoteTab,
} from '@/types/vendor';

interface VendorListSource {
  vendors: Vendor[];
  categories: Category[];
  projects: Project[];
  quotes: Quote[];
  summaries?: VendorHistorySummary[];
}

const OFFER_PREDICATES: Record<OfferFilter, (item: VendorListItem) => boolean> = {
  all: () => true,
  approved: (item) => item.approvedCount > 0,
  ongoing: (item) => item.ongoingCount > 0,
  archived: (item) => item.archivedCount > 0,
  none: (item) => !item.hasQuotes,
};

const TAB_PREDICATES: Record<VendorQuoteTab, (row: VendorQuoteRow) => boolean> = {
  all: () => true,
  approved: (row) => row.quote.status === 'approved',
  ongoing: (row) => row.ongoing,
  archived: (row) => row.archived,
};

export function getArchivedProjectIds(projects: Project[]): Set<string> {
  return new Set(projects.filter((project) => project.archivedAt).map((project) => project.id));
}

function isQuoteArchived(quote: Quote, archivedProjectIds: Set<string>): boolean {
  return Boolean(quote.archivedAt) || archivedProjectIds.has(quote.projectId);
}

function isQuoteOngoing(quote: Quote, archivedProjectIds: Set<string>): boolean {
  return !isQuoteArchived(quote, archivedProjectIds) && ONGOING_STATUSES.includes(quote.status);
}

export function buildVendorListItems({
  vendors,
  categories,
  projects,
  quotes,
  summaries = [],
}: VendorListSource): VendorListItem[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const summaryByVendor = new Map(summaries.map((summary) => [summary.vendorId, summary]));
  const quotesByVendor = groupBy(quotes, (quote) => quote.vendorId);
  const archivedProjectIds = getArchivedProjectIds(projects);

  return vendors.map((vendor) => {
    const vendorQuotes = quotesByVendor.get(vendor.id) ?? [];
    const summary = summaryByVendor.get(vendor.id);

    const approvedCount = summary
      ? summary.approvedProjectIds.length
      : new Set(
          vendorQuotes.filter((quote) => quote.status === 'approved').map((quote) => quote.projectId),
        ).size;

    const archivedCount = summary
      ? summary.archivedUnchosenCount
      : vendorQuotes.filter(
          (quote) => quote.status !== 'approved' && isQuoteArchived(quote, archivedProjectIds),
        ).length;

    const ongoingCount = vendorQuotes.filter((quote) =>
      isQuoteOngoing(quote, archivedProjectIds),
    ).length;

    return {
      vendor,
      categoryName: categoryNames.get(vendor.categoryId) ?? 'Tanpa Kategori',
      approvedCount,
      ongoingCount,
      archivedCount,
      hasQuotes: vendorQuotes.length > 0 || approvedCount > 0 || archivedCount > 0,
    };
  });
}

export function filterVendorItems(
  items: VendorListItem[],
  { query, categoryId, offer }: VendorFilters,
): VendorListItem[] {
  const needle = query.trim().toLowerCase();

  return items.filter((item) => {
    if (categoryId !== ALL_FILTER_VALUE && item.vendor.categoryId !== categoryId) return false;
    if (!OFFER_PREDICATES[offer](item)) return false;
    if (!needle) return true;
    const { name, pic, description, chatContact } = item.vendor;
    return [name, pic, description, chatContact].some((field) =>
      normalizeText(field).toLowerCase().includes(needle),
    );
  });
}

export function mergeVendorQuotes(
  vendorId: string,
  activeQuotes: Quote[],
  historyQuotes: Quote[] | null,
): Quote[] {
  const merged = new Map<string, Quote>();
  [...activeQuotes, ...(historyQuotes ?? [])]
    .filter((quote) => quote.vendorId === vendorId)
    .forEach((quote) => merged.set(quote.id, quote));
  return [...merged.values()];
}

export function buildVendorQuoteRows(
  quotes: Quote[],
  projects: Project[],
  categories: Category[],
): VendorQuoteRow[] {
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const archivedProjectIds = getArchivedProjectIds(projects);

  return quotes
    .map((quote) => ({
      quote,
      projectName: projectNames.get(quote.projectId) ?? 'Proyek tidak ditemukan',
      categoryName: categoryNames.get(quote.categoryId) ?? 'Kategori Lainnya',
      archived: isQuoteArchived(quote, archivedProjectIds),
      ongoing: isQuoteOngoing(quote, archivedProjectIds),
    }))
    .sort((a, b) => b.quote.createdAt.localeCompare(a.quote.createdAt));
}

export function filterQuoteRows(rows: VendorQuoteRow[], tab: VendorQuoteTab): VendorQuoteRow[] {
  return rows.filter(TAB_PREDICATES[tab]);
}

export function countQuoteRows(rows: VendorQuoteRow[]): QuoteCounts {
  const tabs = Object.keys(TAB_PREDICATES) as VendorQuoteTab[];
  return Object.fromEntries(
    tabs.map((tab) => [tab, filterQuoteRows(rows, tab).length]),
  ) as QuoteCounts;
}