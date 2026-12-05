'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, X, ExternalLink, PackageCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { PriceChangeBadge } from '@/components/shared/PriceChangeBadge';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { formatCurrency } from '@/lib/utils/format';

export function ApprovalCard({
  approval,
  inventoryItems = [],
  thresholdPct = 10,
  onAction,
}) {
  const [selectedItemId, setSelectedItemId] = useState(
    approval.approved_inventory_item_id || approval.proposed_inventory_item_id || ''
  );
  const [receivedQty, setReceivedQty] = useState(
    approval.received_quantity ?? approval.invoice_quantity ?? ''
  );
  const [verifyReceipt, setVerifyReceipt] = useState(true);
  const [comment, setComment] = useState(approval.review_comment || '');
  const [confirmState, setConfirmState] = useState({ open: false, action: null });
  const [submitting, setSubmitting] = useState(false);

  const currency = approval.invoices?.currency || 'INR';
  const isPending = approval.status === 'pending';

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onAction(approval.id, {
        action: confirmState.action,
        approved_inventory_item_id: selectedItemId || null,
        received_quantity: receivedQty,
        verify_receipt: verifyReceipt,
        review_comment: comment,
      });
      setConfirmState({ open: false, action: null });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Card className="overflow-hidden">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-[#111318]">
                  {approval.invoice_lines?.raw_description || 'Invoice Line Item'}
                </h3>
                <PriceChangeBadge
                  changePct={approval.price_difference_pct}
                  thresholdPct={thresholdPct}
                />
                <Badge
                  variant={
                    approval.status === 'approved'
                      ? 'success'
                      : approval.status === 'rejected'
                      ? 'destructive'
                      : 'warning'
                  }
                >
                  {approval.status}
                </Badge>
              </div>
              <p className="text-xs text-[#575b66]">{approval.mismatch_reason}</p>
            </div>

            <Link
              href={`/invoices/${approval.invoice_id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline shrink-0"
            >
              Invoice {approval.invoices?.invoice_number || ''}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#111318]/8 bg-[#FAF9F6] p-3 text-xs sm:grid-cols-5">
            <div>
              <p className="text-[#787c87]">Previous Price</p>
              <p className="font-semibold font-mono tabular-nums text-[#111318]">
                {formatCurrency(approval.previous_price, currency)}
              </p>
            </div>
            <div>
              <p className="text-[#787c87]">New Price</p>
              <p className="font-semibold font-mono tabular-nums text-[#111318]">
                {formatCurrency(approval.new_price, currency)}
              </p>
            </div>
            <div>
              <p className="text-[#787c87]">Billed Qty</p>
              <p className="font-semibold font-mono tabular-nums text-[#111318]">
                {approval.invoice_quantity ?? '—'} {approval.invoice_lines?.unit || ''}
              </p>
            </div>
            <div>
              <p className="text-[#787c87]">AI Confidence</p>
              <p className="font-semibold font-mono tabular-nums text-[#111318]">
                {approval.ai_confidence !== null && approval.ai_confidence !== undefined
                  ? `${Math.round(Number(approval.ai_confidence) * 100)}%`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#787c87]">Supplier</p>
              <p className="truncate font-semibold text-[#111318]">
                {approval.invoices?.suppliers?.name ||
                  approval.invoices?.extracted_supplier_name ||
                  'Unknown'}
              </p>
            </div>
          </div>

          {/* Editable Match & Receipt Verification */}
          {isPending ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
              <div className="space-y-1.5">
                <Label>Matched Inventory Item</Label>
                <Select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                >
                  <option value="">-- Unmatched / New Item --</option>
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.unit})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Actual Received Quantity</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={receivedQty}
                  onChange={(e) => setReceivedQty(e.target.value)}
                  placeholder="Enter received qty"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Review Comment</Label>
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional note or rejection reason"
                />
              </div>
            </div>
          ) : (
            approval.review_comment && (
              <p className="text-xs text-slate-600 italic">
                Review note: &ldquo;{approval.review_comment}&rdquo;
              </p>
            )
          )}

          {isPending && (
            <div className="flex flex-col gap-3 border-t border-[#111318]/8 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-[#111318] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifyReceipt}
                  onChange={(e) => setVerifyReceipt(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                />
                <PackageCheck className="h-4 w-4 text-[#0F766E]" />
                <span>Verify goods receipt &amp; record stock movement on approval</span>
              </label>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => setConfirmState({ open: true, action: 'reject' })}
                >
                  <X className="h-4 w-4" />
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setConfirmState({ open: true, action: 'approve' })}
                >
                  <Check className="h-4 w-4" />
                  Approve
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((s) => ({ ...s, open }))}
        title={
          confirmState.action === 'approve'
            ? 'Approve Invoice Item?'
            : 'Reject Invoice Item?'
        }
        description={
          confirmState.action === 'approve'
            ? verifyReceipt
              ? 'This will approve the price/match and record a verified stock movement.'
              : 'This will approve the item without updating stock until receipt is verified.'
            : 'Existing inventory values and stock will remain unchanged.'
        }
        confirmLabel={confirmState.action === 'approve' ? 'Approve' : 'Reject'}
        variant={confirmState.action === 'reject' ? 'destructive' : 'default'}
        loading={submitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
