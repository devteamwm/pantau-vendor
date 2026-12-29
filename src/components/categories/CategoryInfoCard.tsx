import { DataCard } from '@/components/shared/DataCard';
import { InfoField } from '@/components/shared/InfoField';
import { formatNumericDateId } from '@/lib/formatters';
import type { Category } from '@/types/procurement';

interface CategoryInfoCardProps {
  category: Category;
  vendorCount: number;
}

export function CategoryInfoCard({ category, vendorCount }: CategoryInfoCardProps) {
  return (
    <DataCard title="Info kategori">
      <dl className="space-y-4">
        <InfoField label="Nama kategori">{category.name}</InfoField>
        <InfoField label="Vendor terdaftar">{vendorCount} vendor</InfoField>
        <InfoField label="Dibuat pada">{formatNumericDateId(category.createdAt)}</InfoField>
      </dl>
    </DataCard>
  );
}