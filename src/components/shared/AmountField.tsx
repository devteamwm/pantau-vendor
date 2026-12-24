import { Input } from '@/components/ui/input';
import { formatRupiahCompact, formatRupiahFull, parseRupiahInput } from '@/lib/formatters';

interface AmountFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function AmountField({ id, value, onChange, disabled = false }: AmountFieldProps) {
  const parsed = parseRupiahInput(value);

  return (
    <div className="grid gap-2">
      <div className="flex">
        <span className="inline-flex h-11 items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground">
          Rp
        </span>
        <Input
          id={id}
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Contoh: 640jt"
          className="h-11 rounded-l-none tabular-nums"
        />
      </div>
      <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-xs">
        <span>Nominal terformat:</span>
        <span className="font-semibold tabular-nums">
          {parsed === null ? '0' : `${formatRupiahFull(parsed)} (${formatRupiahCompact(parsed)})`}
        </span>
      </div>
    </div>
  );
}