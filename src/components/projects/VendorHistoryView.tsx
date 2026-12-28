import { ActivityList } from '@/components/shared/ActivityList';
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { TimelineEvent } from '@/types/history';

interface VendorHistoryViewProps {
  vendorName: string;
  packageName: string;
  events: TimelineEvent[];
}

export function VendorHistoryView({
  vendorName,
  packageName,
  events,
}: VendorHistoryViewProps) {
  return (
    <>
      <DialogHeader className="shrink-0 border-b px-16 py-6 text-center">
        <DialogTitle className="text-xl font-bold text-primary">Riwayat vendor</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {events.length} aktivitas tercatat untuk {vendorName}, kategori{' '}
          {packageName}.
        </DialogDescription>
      </DialogHeader>
      <ActivityList
        events={events}
        variant="vendor"
        alwaysShowOtherFilter={false}
        emptyDescription="Aktivitas vendor akan muncul di sini."
      />
    </>
  );
}
