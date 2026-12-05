import Link from 'next/link';
import { Bot, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils/format';

export function AgentActivityTimeline({ runs = [], restaurantName }) {
  return (
    <div className="relative space-y-4 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-[#111318]/10">
      {runs.map((run) => {
        const Icon =
          run.status === 'success'
            ? CheckCircle2
            : run.status === 'warning'
            ? AlertTriangle
            : XCircle;
        const iconColor =
          run.status === 'success'
            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
            : run.status === 'warning'
            ? 'text-amber-700 bg-amber-50 border-amber-200'
            : 'text-red-700 bg-red-50 border-red-200';

        return (
          <div key={run.id} className="relative flex gap-4 pl-10">
            <div
              className={`absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full border ${iconColor}`}
            >
              <Icon className="h-4 w-4" />
            </div>

            <div className="flex-1 rounded-xl border border-[#111318]/10 bg-white p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#111318]">
                    <Bot className="h-3.5 w-3.5 text-[#0F766E]" />
                    {run.action_name}()
                  </span>
                  <Badge variant="secondary">{run.trigger_type}</Badge>
                  <Badge
                    variant={
                      run.status === 'success'
                        ? 'success'
                        : run.status === 'warning'
                        ? 'warning'
                        : 'destructive'
                    }
                  >
                    {run.status}
                  </Badge>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#787c87]">
                  {formatDate(run.created_at, 'dd MMM yyyy, HH:mm:ss')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#575b66]">
                <span>Restaurant: <strong className="text-[#111318]">{restaurantName}</strong></span>
                {run.invoices?.invoice_number && (
                  <Link
                    href={`/invoices/${run.invoice_id}`}
                    className="text-[#0F766E] hover:underline font-medium"
                  >
                    Invoice {run.invoices.invoice_number}
                  </Link>
                )}
                {run.model_name && (
                  <span className="font-mono text-[11px]">
                    {run.model_name} ({run.input_tokens || 0} in / {run.output_tokens || 0} out ·{' '}
                    {run.duration_ms || 0}ms · est. \${Number(run.estimated_cost_usd || 0).toFixed(6)})
                  </span>
                )}
              </div>

              {run.result_payload && Object.keys(run.result_payload).length > 0 && (
                <pre className="overflow-x-auto rounded-lg border border-[#111318]/8 bg-[#FAF9F6] p-2.5 text-[11px] text-[#111318] font-mono">
                  {JSON.stringify(run.result_payload, null, 2)}
                </pre>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
