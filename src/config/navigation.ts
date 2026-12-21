import { FolderOpen, History, Layers, User, type LucideIcon } from 'lucide-react';
import type { ActiveTab } from '@/types/procurement';

export interface NavigationItem {
  key: ActiveTab;
  label: string;
  icon: LucideIcon;
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { key: 'projects', label: 'Proyek', icon: FolderOpen },
  { key: 'vendors', label: 'Vendor', icon: User },
  { key: 'categories', label: 'Kategori Vendor', icon: Layers },
  { key: 'history', label: 'History', icon: History },
];