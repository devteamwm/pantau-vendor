import { ALL_FILTER_VALUE } from '@/config/filters';
import { getAckStatus } from '@/lib/ackStatus';
import { groupBy } from '@/lib/collections';
import { packageKey, projectArchiveEvents, quoteEvents, sortTimeline } from '@/lib/history';
import { compareQuotes, getQuoteStage } from '@/lib/quotes';
import { formatActor } from '@/lib/user';
import type { TimelineEvent } from '@/types/history';
import type { Category, Project, Quote, Vendor } from '@/types/procurement';
import type {
  ProjectFilters,
  ProjectListItem,
  ProjectPackage,
  QuoteRow,
  QuoteStage,
  QuoteStageCounts,
} from '@/types/project';
import type { ActivityEntry, QuoteReviewState } from '@/types/review';

export function getVisibleQuotes(project: Project, quotes: Quote[]): Quote[] {
  const own = quotes.filter((quote) => quote.projectId === project.id);
  return project.archivedAt ? own : own.filter((quote) => !quote.archivedAt);
}

export function buildProjectPackages(
  quotes: Quote[],
  categories: Category[],
  vendorMap: Map<string, Vendor>,
  reviewStates: Record<string, QuoteReviewState>,
): ProjectPackage[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  return [...groupBy(quotes, (quote) => quote.categoryId).entries()]
    .map(([categoryId, group]): ProjectPackage => {
      const rows = [...group].sort(compareQuotes).map((quote): QuoteRow => {
        const state = reviewStates[quote.id];
        const stage = getQuoteStage(quote, state);
        return {
          quote,
          vendor: vendorMap.get(quote.vendorId),
          stage,
          revised: stage === 'on_review' && Boolean(state?.revised),
          vendorArchived: Boolean(quote.vendorArchivedAt),
        };
      });

      return {
        key: packageKey(group[0].projectId, categoryId),
        projectId: group[0].projectId,
        categoryId,
        categoryName: categoryNames.get(categoryId) ?? 'Kategori Lainnya',
        vendorCount: rows.length,
        rows,
        approvedRow: rows.find((row) => row.stage === 'approved') ?? null,
        archived: group.some((quote) => Boolean(quote.archivedAt)),
      };
    })
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName, 'id'));
}

export function buildProjectListItems(
  projects: Project[],
  quotes: Quote[],
  historyReady: boolean,
): ProjectListItem[] {
  return projects
    .map((project): ProjectListItem => {
      const projectQuotes = getVisibleQuotes(project, quotes);
      const groups = groupBy(projectQuotes, (quote) => quote.categoryId);
      const approvedCount = [...groups.values()].filter((group) =>
        group.some((quote) => quote.status === 'approved'),
      ).length;

      return {
        project,
        ready: !project.archivedAt || historyReady,
        packageCount: groups.size,
        approvedCount,
        status: getAckStatus(approvedCount, groups.size, Boolean(project.finishedAt)),
        categoryIds: new Set(groups.keys()),
        vendorIds: new Set(projectQuotes.map((quote) => quote.vendorId)),
      };
    })
    .sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt));
}

export function filterProjectItems(
  items: ProjectListItem[],
  { query, status, categoryId, vendorId }: ProjectFilters,
): ProjectListItem[] {
  const needle = query.trim().toLowerCase();

  return items.filter(
    (item) =>
      (!needle || item.project.name.toLowerCase().includes(needle)) &&
      (status === ALL_FILTER_VALUE || (item.ready && item.status === status)) &&
      (categoryId === ALL_FILTER_VALUE || item.categoryIds.has(categoryId)) &&
      (vendorId === ALL_FILTER_VALUE || item.vendorIds.has(vendorId)),
  );
}

export function buildProjectsOverview(vendors: Vendor[], projects: Project[], quotes: Quote[]) {
  const archivedProjectIds = new Set(
    projects.filter((project) => project.archivedAt).map((project) => project.id),
  );
  const live = quotes.filter(
    (quote) =>
      !quote.archivedAt && !quote.vendorArchivedAt && !archivedProjectIds.has(quote.projectId),
  );
  const waiting = live.filter((quote) => quote.status === 'waiting');

  let readyPackageCount = 0;
  let readyQuoteCount = 0;
  groupBy(live, (quote) => packageKey(quote.projectId, quote.categoryId)).forEach((group) => {
    if (group.some((quote) => quote.status === 'approved')) return;
    const incoming = group.filter(
      (quote) => quote.status === 'submitted' || quote.status === 'negotiating',
    );
    if (incoming.length === 0) return;
    readyPackageCount += 1;
    readyQuoteCount += incoming.length;
  });

  return {
    vendorCount: vendors.length,
    categoryCount: new Set(vendors.map((vendor) => vendor.categoryId)).size,
    waitingPackageCount: new Set(
      waiting.map((quote) => packageKey(quote.projectId, quote.categoryId)),
    ).size,
    waitingVendorCount: waiting.length,
    readyPackageCount,
    readyQuoteCount,
  };
}

export function countStages(rows: QuoteRow[]): QuoteStageCounts {
  const counts: QuoteStageCounts = { pending: 0, on_review: 0, approved: 0, rejected: 0 };
  rows.forEach((row) => {
    if (!row.vendorArchived) counts[row.stage] += 1;
  });
  return counts;
}

export function filterPackagesByStage(
  packages: ProjectPackage[],
  stage: QuoteStage | null,
): ProjectPackage[] {
  if (!stage) return packages;
  return packages
    .map((pkg) => ({
      ...pkg,
      rows: pkg.rows.filter((row) => !row.vendorArchived && row.stage === stage),
    }))
    .filter((pkg) => pkg.rows.length > 0);
}

export function buildProjectActivity(
  project: Project,
  quotes: Quote[],
  vendorMap: Map<string, Vendor>,
  activity: ActivityEntry[],
  userNamesByEmail: Record<string, string>,
): TimelineEvent[] {
  return sortTimeline([
    {
      id: `${project.id}:created`,
      title: 'Proyek dibuat',
      at: project.createdAt,
      actor: formatActor(project.createdBy, userNamesByEmail),
    },
    ...quoteEvents(quotes, vendorMap, userNamesByEmail),
    ...projectArchiveEvents(project, userNamesByEmail),
    ...activity.filter((entry) => entry.projectId === project.id),
  ]);
}

export function buildQuoteActivity(
  quote: Quote,
  vendorMap: Map<string, Vendor>,
  activity: ActivityEntry[],
  userNamesByEmail: Record<string, string>,
): TimelineEvent[] {
  return sortTimeline([
    ...quoteEvents([quote], vendorMap, userNamesByEmail),
    ...activity.filter(
      (entry) =>
        entry.quoteId === quote.id ||
        (!entry.quoteId &&
          entry.projectId === quote.projectId &&
          entry.categoryId === quote.categoryId),
    ),
  ]);
}