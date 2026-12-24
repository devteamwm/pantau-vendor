import type { Category, CategorySummary, Vendor } from '@/types/procurement';

export function withVendorCounts(categories: Category[], vendors: Vendor[]): CategorySummary[] {
  const counts = new Map<string, number>();
  vendors.forEach((vendor) => {
    counts.set(vendor.categoryId, (counts.get(vendor.categoryId) ?? 0) + 1);
  });
  return categories
    .map((category, index) => ({ category, index }))
    .sort((a, b) => {
      const byCreatedAt =
        Date.parse(b.category.createdAt) - Date.parse(a.category.createdAt);
      return Number.isNaN(byCreatedAt) || byCreatedAt === 0
        ? b.index - a.index
        : byCreatedAt;
    })
    .map(({ category }) => ({
      ...category,
      vendorCount: counts.get(category.id) ?? 0,
    }));
}

export function isDuplicateCategoryName(
  categories: Category[],
  name: string,
  ignoreId?: string,
): boolean {
  const target = name.trim().toLowerCase();
  return categories.some(
    (category) => category.id !== ignoreId && category.name.trim().toLowerCase() === target,
  );
}