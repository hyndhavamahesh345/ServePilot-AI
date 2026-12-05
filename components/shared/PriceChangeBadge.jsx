import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function PriceChangeBadge({ changePct, thresholdPct = 10 }) {
  if (changePct === null || changePct === undefined || Number.isNaN(Number(changePct))) {
    return <Badge variant="secondary">New Item</Badge>;
  }

  const pct = Number(changePct);
  if (Math.abs(pct) < 0.01) {
    return (
      <Badge variant="secondary">
        <Minus className="h-3 w-3" />
        0.0%
      </Badge>
    );
  }

  if (pct > 0) {
    const isHigh = pct >= thresholdPct;
    return (
      <Badge variant={isHigh ? 'destructive' : 'warning'}>
        <ArrowUpRight className="h-3 w-3" />
        +{pct.toFixed(1)}%
      </Badge>
    );
  }

  return (
    <Badge variant="success">
      <ArrowDownRight className="h-3 w-3" />
      {pct.toFixed(1)}%
    </Badge>
  );
}
