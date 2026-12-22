import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface PillTab<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface PillTabsProps<T extends string> {
  tabs: PillTab<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function PillTabs<T extends string>({ tabs, value, onChange }: PillTabsProps<T>) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as T)}>
      <TabsList className="h-10 border bg-card p-1">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.key}
            value={tab.key}
            className="px-4 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
          >
            {tab.label}
            {tab.count !== undefined && ` (${tab.count})`}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}