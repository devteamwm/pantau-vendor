import { ALL_FILTER_VALUE, type FilterOption } from '@/config/filters';
import { getAckStatus } from '@/lib/ackStatus';
import { groupBy } from '@/lib/collections';
import { toDateKey } from '@/lib/dates';
import { compareQuotes } from '@/lib/quotes';
import { formatActor } from '@/lib/user';
import type {
  HistoryFilters,
  HistoryPackage,
  HistoryPackageFilters,
  HistoryProject,
  HistoryStatus,
  HistoryStatusFilter,
  TimelineEvent,
} from '@/types/history';
import type { Category, HistoryData, Project, Quote, Vendor } from '@/types/procurement';

export function packageKey(projectId: string, categoryId: string): string {
  return `${projectId}:${categoryId}`;
}

function byArchivedDesc(a: string | null, b: string | null): number {
  return (b ?? '').localeCompare(a ?? '');
}

export function buildHistoryPackages(history: HistoryData, categories: Category[]): HistoryPackage[] {
  const projectById = new Map(history.projects.map((project) => [project.id, project]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const groups = groupBy(history.quotes, (quote) => packageKey(quote.projectId, quote.categoryId));

  return [...groups.entries()]
    .map(([key, quotes]): HistoryPackage => {
      const [first] = quotes;
      const project = projectById.get(first.projectId) ?? null;
      const ownArchive = quotes.find((quote) => quote.archivedAt);
      const sortedQuotes = [...quotes].sort(compareQuotes);
      const approvedQuote = sortedQuotes.find((quote) => quote.status === 'approved') ?? null;

      return {
        key,
        projectId: first.projectId,
        categoryId: first.categoryId,
        project,
        projectName: project?.name ?? 'Proyek tidak ditemukan',
        categoryName: categoryNames.get(first.categoryId) ?? 'Kategori Lainnya',
        projectArchived: Boolean(project?.archivedAt),
        quotes: sortedQuotes,
        approvedQuote,
        status: approvedQuote ? 'approved' : 'pending',
        archivedAt: ownArchive?.archivedAt ?? project?.archivedAt ?? null,
        archivedBy: ownArchive?.archivedBy ?? project?.archivedBy ?? null,
        archivedSeparately: Boolean(ownArchive),
      };
    })
    .sort((a, b) => byArchivedDesc(a.archivedAt, b.archivedAt));
}

export function buildHistoryProjects(
  history: HistoryData,
  packages: HistoryPackage[],
): HistoryProject[] {
  const packagesByProject = groupBy(packages, (pkg) => pkg.projectId);

  return history.projects
    .filter((project) => project.archivedAt)
    .map((project): HistoryProject => {
      const projectPackages = [...(packagesByProject.get(project.id) ?? [])].sort((a, b) =>
        a.categoryName.localeCompare(b.categoryName, 'id'),
      );
      const approvedCount = projectPackages.filter((pkg) => pkg.approvedQuote).length;
      return {
        project,
        packages: projectPackages,
        approvedCount,
        status: getAckStatus(
          approvedCount,
          projectPackages.length,
          Boolean(project.finishedAt),
        ),
      };
    })
    .sort((a, b) => byArchivedDesc(a.project.archivedAt, b.project.archivedAt));
}

function matchesStatus(status: HistoryStatus, filter: HistoryStatusFilter): boolean {
  return filter === ALL_FILTER_VALUE || status === filter;
}

function matchesDate(archivedAt: string | null, date: Date | undefined): boolean {
  if (!date) return true;
  return archivedAt !== null && toDateKey(archivedAt) === toDateKey(date);
}

function matchesQuery(fields: string[], query: string): boolean {
  const needle = query.trim().toLowerCase();
  return !needle || fields.some((field) => field.toLowerCase().includes(needle));
}

export function filterHistoryProjects(
  items: HistoryProject[],
  { query, status, date }: HistoryFilters,
): HistoryProject[] {
  return items.filter(
    (item) =>
      matchesStatus(item.status, status) &&
      matchesDate(item.project.archivedAt, date) &&
      matchesQuery([item.project.name], query),
  );
}

export function filterHistoryPackages(
  items: HistoryPackage[],
  { query, status, date, projectId }: HistoryPackageFilters,
): HistoryPackage[] {
  return items.filter(
    (item) =>
      (projectId === ALL_FILTER_VALUE || item.projectId === projectId) &&
      matchesStatus(item.status, status) &&
      matchesDate(item.archivedAt, date) &&
      matchesQuery([item.categoryName, item.projectName], query),
  );
}

export function hasActiveHistoryFilters({
  query,
  status,
  date,
  projectId = ALL_FILTER_VALUE,
}: Partial<HistoryPackageFilters>): boolean {
  return (
    Boolean(query?.trim()) ||
    (status !== undefined && status !== ALL_FILTER_VALUE) ||
    Boolean(date) ||
    projectId !== ALL_FILTER_VALUE
  );
}

export function buildProjectFilterOptions(packages: HistoryPackage[]): FilterOption[] {
  const names = new Map(packages.map((pkg) => [pkg.projectId, pkg.projectName]));
  const projectOptions = [...names.entries()]
    .sort((a, b) => a[1].localeCompare(b[1], 'id'))
    .map(([value, label]) => ({ value, label }));
  return [{ value: ALL_FILTER_VALUE, label: 'Semua proyek' }, ...projectOptions];
}

export function sortTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

export function quoteEvents(
  quotes: Quote[],
  vendorMap: Map<string, Vendor>,
  userNamesByEmail: Record<string, string> = {},
): TimelineEvent[] {
  return quotes.flatMap((quote) => {
    const vendorName = vendorMap.get(quote.vendorId)?.name ?? 'Vendor';
    const events: TimelineEvent[] = [
      {
        id: `${quote.id}:submitted`,
        title: `Penawaran ${vendorName} masuk`,
        at: quote.createdAt,
        actor: formatActor(quote.createdBy, userNamesByEmail),
      },
    ];
    if (quote.approvedAt) {
      events.push({
        id: `${quote.id}:approved`,
        title: `${vendorName} di-ACC`,
        at: quote.approvedAt,
        actor: formatActor(quote.approvedBy, userNamesByEmail),
      });
    }
    return events;
  });
}

function packageArchiveEvents(
  pkg: HistoryPackage,
  userNamesByEmail: Record<string, string>,
): TimelineEvent[] {
  if (!pkg.archivedSeparately || !pkg.archivedAt) return [];
  return [
    {
      id: `${pkg.key}:archived`,
      title: `Kategori ${pkg.categoryName} diarsipkan`,
      at: pkg.archivedAt,
      actor: formatActor(pkg.archivedBy, userNamesByEmail),
    },
  ];
}

export function projectArchiveEvents(
  project: Project | null,
  userNamesByEmail: Record<string, string> = {},
): TimelineEvent[] {
  if (!project?.archivedAt) return [];
  return [
    {
      id: `${project.id}:archived`,
      title: 'Proyek diarsipkan',
      at: project.archivedAt,
      actor: formatActor(project.archivedBy, userNamesByEmail),
    },
  ];
}

export function buildProjectTimeline(
  { project, packages }: HistoryProject,
  vendorMap: Map<string, Vendor>,
  userNamesByEmail: Record<string, string>,
): TimelineEvent[] {
  return sortTimeline([
    {
      id: `${project.id}:created`,
      title: 'Proyek dibuat',
      at: project.createdAt,
      actor: formatActor(project.createdBy, userNamesByEmail),
    },
    ...packages.flatMap((pkg) => [
      ...quoteEvents(pkg.quotes, vendorMap, userNamesByEmail),
      ...packageArchiveEvents(pkg, userNamesByEmail),
    ]),
    ...projectArchiveEvents(project, userNamesByEmail),
  ]);
}

export function buildPackageTimeline(
  pkg: HistoryPackage,
  vendorMap: Map<string, Vendor>,
  userNamesByEmail: Record<string, string>,
): TimelineEvent[] {
  return sortTimeline([
    ...quoteEvents(pkg.quotes, vendorMap, userNamesByEmail),
    ...packageArchiveEvents(pkg, userNamesByEmail),
    ...projectArchiveEvents(pkg.project, userNamesByEmail),
  ]);
}