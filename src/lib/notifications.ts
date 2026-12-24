import { NOTIFICATION_LIMIT, NOTIFICATION_STYLES } from '@/config/notifications';
import type { AppNotification, NotificationReadState } from '@/types/notification';
import type { Category, Project, Quote, UserRole, Vendor } from '@/types/procurement';
import type { ActivityEntry } from '@/types/review';

export interface NotificationSource {
  role: UserRole;
  quotes: Quote[];
  vendors: Vendor[];
  projects: Project[];
  categories: Category[];
  activity: ActivityEntry[];
}

type NotificationDraft = Omit<AppNotification, 'read'>;

export function buildNotifications(
  { role, quotes, vendors, projects, categories, activity }: NotificationSource,
  readState: NotificationReadState,
): AppNotification[] {
  const vendorNames = new Map(vendors.map((vendor) => [vendor.id, vendor.name]));
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const readIds = new Set(readState.readIds);
  const readAllTime = readState.readAllAt ? new Date(readState.readAllAt).getTime() : 0;

  const describeTarget = (projectId: string, categoryId: string) =>
    `kategori ${categoryNames.get(categoryId) ?? 'Lainnya'} proyek ${projectNames.get(projectId) ?? 'tidak ditemukan'}`;

  const quoteDrafts = quotes.flatMap((quote): NotificationDraft[] => {
    const vendorName = vendorNames.get(quote.vendorId) ?? 'Vendor';
    const target = describeTarget(quote.projectId, quote.categoryId);
    const drafts: NotificationDraft[] = [
      {
        id: `${quote.id}:submitted`,
        kind: 'quote_submitted',
        title: `Penawaran ${vendorName} masuk`,
        description: `Penawaran ${target} menunggu direview.`,
        at: quote.createdAt,
        projectId: quote.projectId,
      },
    ];
    if (quote.approvedAt) {
      drafts.push({
        id: `${quote.id}:approved:${quote.approvedAt}`,
        kind: 'quote_approved',
        title: `${vendorName} di-ACC`,
        description: `Penawaran ${target} telah disetujui.`,
        at: quote.approvedAt,
        projectId: quote.projectId,
      });
    }
    return drafts;
  });

  const activityDrafts = activity.flatMap((entry): NotificationDraft[] =>
    entry.kind
      ? [
          {
            id: `activity:${entry.id}`,
            kind: entry.kind,
            title: entry.title,
            description: `Pada ${describeTarget(entry.projectId, entry.categoryId)}, oleh ${entry.actor}.`,
            at: entry.at,
            projectId: entry.projectId,
          },
        ]
      : [],
  );

  return [...quoteDrafts, ...activityDrafts]
    .filter((draft) => NOTIFICATION_STYLES[draft.kind].recipients.includes(role))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, NOTIFICATION_LIMIT)
    .map((draft) => ({
      ...draft,
      read: readIds.has(draft.id) || new Date(draft.at).getTime() <= readAllTime,
    }));
}