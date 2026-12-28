import { History } from 'lucide-react';
import { ActivityList } from '@/components/shared/ActivityList';
import { Button } from '@/components/ui/button';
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
  onClose: () => void;
}

export function VendorHistoryView({
  vendorName,
  packageName,
  events,
  onClose,
}: VendorHistoryViewProps) {
  return (
    <>
      <DialogHeader className="shrink-0 border-b px-6 py-6 pr-16 text-left">
        <DialogTitle className="flex items-center gap-2.5 text-[22px] text-primary">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/5">
            <History className="size-4" aria-hidden="true" />
          </span>
          Riwayat vendor
        </DialogTitle>
        <DialogDescription className="text-[13px]">
          {events.length} aktivitas tercatat untuk {vendorName}, kategori{' '}
          {packageName}.
        </DialogDescription>
      </DialogHeader>
      <ActivityList
        events={events}
        variant="vendor"
        alwaysShowOtherFilter={false}
        emptyDescription="Aktivitas vendor akan muncul di sini."
        footerAction={
          <Button variant="outline" className="h-11 px-5" onClick={onClose}>
            Tutup
          </Button>
        }
      />
    </>
  );
}
