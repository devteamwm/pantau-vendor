interface StatCardProps {
  title: string;
  value: string | number;
  caption: string;
}

export function StatCard({ title, value, caption }: StatCardProps) {
  return (
    <div className="space-y-1 rounded-xl border bg-card p-4">
      <p className="text-sm font-bold text-primary">{title}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-foreground">{caption}</p>
    </div>
  );
}