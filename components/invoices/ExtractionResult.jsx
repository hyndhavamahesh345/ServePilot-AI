'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CheckCircle2, AlertTriangle, Cpu, PackageCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PriceChangeBadge } from '@/components/shared/PriceChangeBadge';
import { formatCurrency, formatDate } from '@/lib/utils/format';

export function ExtractionResult({ invoice, lines = [], goodsReceipt, onVerified }) {
  const [verifying, setVerifying] = useState(false);
  const currency = invoice?.currency || 'INR';
  const hasPendingReview = lines.some((l) => l.needs_review);

  async function handleVerifyReceipt() {
    setVerifying(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/receive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to verify goods receipt');
      }
      toast.success(`Goods receipt verified (${data.movementsCreated} stock movements recorded).`);
      onVerified?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Extracted Invoice Summary</CardTitle>
            <CardDescription>
              Structured header &amp; AI processing telemetry
            </CardDescription>
          </div>
          {invoice.ai_model && (
            <div className="rounded-lg border border-[#111318]/10 bg-[#FAF9F6] px-3 py-1.5 text-right">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#111318]">
                <Cpu className="h-3.5 w-3.5 text-[#0F766E]" />
                {invoice.ai_model}
              </div>
              <p className="text-[11px] font-mono tabular-nums text-[#575b66]">
                {invoice.input_tokens || 0} in / {invoice.output_tokens || 0} out ·{' '}
                Est. AI cost: \${Number(invoice.estimated_ai_cost_usd || 0).toFixed(6)}
              </p>
              <p className="text-[10px] text-[#787c87]">
                AI processing cost estimate only (excl. storage/DB/hosting)
              </p>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#787c87]">Supplier</p>
              <p className="text-sm font-semibold text-[#111318]">
                {invoice.suppliers?.name || invoice.extracted_supplier_name || 'Unknown'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787c87]">Invoice Number</p>
              <p className="text-sm font-semibold font-mono text-[#111318]">
                {invoice.invoice_number || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787c87]">Invoice Date</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-[#111318]">
                {formatDate(invoice.invoice_date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787c87]">Grand Total</p>
              <p className="text-sm font-bold font-mono tabular-nums text-[#111318]">
                {formatCurrency(invoice.grand_total, currency)}
              </p>
            </div>
          </div>

          {invoice.processing_error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {invoice.processing_error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Line Items Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Matched Line Items ({lines.length})</CardTitle>
            <CardDescription>
              Inventory matching, deterministic price comparison, and discrepancy flags
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {hasPendingReview ? (
              <Link href="/approvals">
                <Button variant="warning" size="sm">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Review Flagged Items
                </Button>
              </Link>
            ) : goodsReceipt?.status === 'verified' ? (
              <div className="flex items-center gap-2">
                <Badge variant="success" className="py-1 px-3">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Goods Receipt Verified
                </Badge>
                <Link href="/inventory">
                  <Button variant="outline" size="sm">
                    View Inventory
                  </Button>
                </Link>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleVerifyReceipt}
                disabled={verifying || lines.length === 0}
              >
                <PackageCheck className="h-4 w-4" />
                {verifying ? 'Verifying...' : 'Verify Goods Receipt & Update Stock'}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#111318]/8 text-[#787c87]">
                <th className="py-2.5 pr-4 font-medium">Invoice Product</th>
                <th className="py-2.5 pr-4 font-medium">Matched Inventory</th>
                <th className="py-2.5 pr-4 font-medium">Qty / Unit</th>
                <th className="py-2.5 pr-4 font-medium">Prev Price</th>
                <th className="py-2.5 pr-4 font-medium">New Price</th>
                <th className="py-2.5 pr-4 font-medium">Price Delta</th>
                <th className="py-2.5 font-medium">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111318]/6">
              {lines.map((line) => (
                <tr key={line.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-[#111318]">{line.raw_description}</p>
                    <p className="text-[11px] text-[#787c87]">
                      AI conf: {line.extraction_confidence ? `${Math.round(line.extraction_confidence * 100)}%` : '—'}
                    </p>
                  </td>
                  <td className="py-3 pr-4">
                    {line.inventory_items ? (
                      <div>
                        <p className="font-medium text-[#111318]">{line.inventory_items.name}</p>
                        <p className="text-[11px] text-[#787c87]">
                          {line.match_method} · {Math.round((line.match_confidence || 0) * 100)}%
                        </p>
                      </div>
                    ) : (
                      <Badge variant="destructive">Unmatched</Badge>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums font-medium text-[#111318]">
                    {line.quantity ?? '—'} {line.unit || ''}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-[#575b66]">
                    {formatCurrency(line.previous_unit_price, currency)}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums font-semibold text-[#111318]">
                    {formatCurrency(line.unit_price, currency)}
                  </td>
                  <td className="py-3 pr-4">
                    <PriceChangeBadge changePct={line.price_change_pct} />
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1">
                      {(line.discrepancy_flags || []).length === 0 ? (
                        <Badge variant="success">Clean</Badge>
                      ) : (
                        (line.discrepancy_flags || []).map((flag) => (
                          <Badge key={flag} variant="warning">
                            {flag.replace(/_/g, ' ')}
                          </Badge>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
