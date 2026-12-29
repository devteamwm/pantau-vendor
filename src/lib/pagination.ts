import { VISIBLE_PAGE_COUNT } from '@/config/pagination';

export function getVisiblePages(current: number, total: number): number[] {
  const start = Math.max(
    1,
    Math.min(current - Math.floor(VISIBLE_PAGE_COUNT / 2), total - VISIBLE_PAGE_COUNT + 1),
  );
  const end = Math.min(total, start + VISIBLE_PAGE_COUNT - 1);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}