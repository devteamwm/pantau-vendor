import type { AckStatus } from './ack';
import type { Project, Quote } from './procurement';

export type HistoryView = 'projects' | 'packages';

export type HistoryStatus = AckStatus;

export type HistoryStatusFilter = 'all' | HistoryStatus;

export type HistoryDetailTarget =
  | { kind: 'project'; projectId: string }
  | { kind: 'package'; projectId: string; categoryId: string };

export interface HistoryPackage {
  key: string;
  projectId: string;
  categoryId: string;
  project: Project | null;
  projectName: string;
  categoryName: string;
  projectArchived: boolean;
  quotes: Quote[];
  approvedQuote: Quote | null;
  status: HistoryStatus;
  archivedAt: string | null;
  archivedBy: string | null;
  archivedSeparately: boolean;
}

export interface HistoryProject {
  project: Project;
  packages: HistoryPackage[];
  approvedCount: number;
  status: HistoryStatus;
}

export type RestoreTarget =
  | { kind: 'project'; item: HistoryProject }
  | { kind: 'package'; item: HistoryPackage };

export interface TimelineEvent {
  id: string;
  title: string;
  at: string;
  actor: string;
}

export interface HistoryFilters {
  query: string;
  status: HistoryStatusFilter;
  date: Date | undefined;
}

export interface HistoryPackageFilters extends HistoryFilters {
  projectId: string;
}