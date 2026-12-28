import { History } from 'lucide-react';
import { ActivityList } from '@/components/shared/ActivityList';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { formatShortDateId } from '@/lib/formatters';
import type { TimelineEvent } from '@/types/history';

interface ActivityTimelineProps {
  title: string;
  events: TimelineEvent[];
}

export function ActivityTimeline({ title, events }: ActivityTimelineProps) {
  const sorted = [...events].sort(
    (a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0),
  );

  return (
    <Dialog>
      <section className="flex flex-col gap-4 rounded-xl border border-primary/10 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary">
            <History className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-primary">
              {title}{' '}
              <span className="ml-1 font-normal text-muted-foreground">
                ({events.length})
              </span>
            </h2>
            <p
              className="mt-1 truncate text-xs text-muted-foreground"
              title={sorted[0]?.title}
            >
              {sorted[0]
                ? `${formatShortDateId(sorted[0].at)} · ${sorted[0].title}`
                : 'Belum ada aktivitas proyek.'}
            </p>
          </div>
        </div>
        <DialogTrigger asChild>
          <Button variant="outline" className="h-11 shrink-0 gap-2 bg-card">
            <History className="size-4" />
            Lihat riwayat
          </Button>
        </DialogTrigger>
      </section>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 border-b px-5 py-5 pr-12 text-left sm:px-6">
          <DialogTitle className="flex items-center gap-2 text-xl text-primary">
            <History className="size-5" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {events.length} aktivitas tercatat. Telusuri perubahan tanpa
            meninggalkan proyek.
          </DialogDescription>
        </DialogHeader>
        <ActivityList
          events={events}
          emptyDescription="Aktivitas proyek akan muncul di sini."
          footerAction={
            <DialogClose asChild>
              <Button variant="outline" className="h-10 px-5">
                Tutup
              </Button>
            </DialogClose>
          }
        />
      </DialogContent>
    </Dialog>
  );
}
