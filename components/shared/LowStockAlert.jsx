import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function LowStockAlert({ currentQty, minQty, unit }) {
  const curr = Number(currentQty ?? 0);
  const min = Number(minQty ?? 0);

  if (curr <= 0) {
    return (
      <Badge variant="destructive">
        <AlertTriangle className="h-3 w-3" />
        Out of stock
      </Badge>
    );
  }

  if (curr <= min) {
    return (
      <Badge variant="warning">
        <AlertTriangle className="h-3 w-3" />
        Low ({curr} / {min} {unit})
      </Badge>
    );
  }

  return <Badge variant="success">Healthy</Badge>;
}
