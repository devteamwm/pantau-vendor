import { DataCard } from '@/components/shared/DataCard';
import { TimelineList } from '@/components/shared/TimelineList';
import type { TimelineEvent } from '@/types/history';

interface ActivityTimelineProps {
  title: string;
  events: TimelineEvent[];
}

export function ActivityTimeline({ title, events }: ActivityTimelineProps) {
  return (
    <DataCard title={title}>
      <TimelineList events={events} />
    </DataCard>
  );
}