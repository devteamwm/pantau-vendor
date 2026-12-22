import { StatCard } from '@/components/shared/StatCard';
import { QUOTE_STAGE_CARDS } from '@/config/projects';
import type { QuoteStage, QuoteStageCounts } from '@/types/project';

interface QuoteStageCardsProps {
  counts: QuoteStageCounts;
  active: QuoteStage | null;
  onToggle: (stage: QuoteStage) => void;
}

export function QuoteStageCards({ counts, active, onToggle }: QuoteStageCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {QUOTE_STAGE_CARDS.map((card) => (
        <StatCard
          key={card.stage}
          title={card.title}
          value={counts[card.stage]}
          caption={card.caption}
          active={active === card.stage}
          onClick={() => onToggle(card.stage)}
        />
      ))}
    </div>
  );
}