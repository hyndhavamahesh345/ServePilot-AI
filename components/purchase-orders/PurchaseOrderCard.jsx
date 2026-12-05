'use client';

import { useState } from 'react';
import { Bot, Check, X, Ban, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { formatCurrency, formatDate } from '@/lib/utils/format';

const PO_BADGE = {
  draft: 'warning',
  pending_approval: 'info',
  approved: 'success',
  rejected: 'destructive',
  cancelled: 'secondary',
};

export function PurchaseOrderCard({ po, currency = 'INR', onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [lines, setLines] = useState(po.purchase_order_lines || []);
  const [confirmState, setConfirmState] = useState({ open: false, status: null });
  const [saving, setSaving] = useState(false);

  const isEditable = po.status === 'draft' || po.status === 'pending_approval';

  function updateLineQty(lineId, newQty) {
    setLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? {
              ...l,
              quantity: newQty,
              estimated_line_total: Number(newQty || 0) * Number(l.estimated_unit_price || 0),
            }
          : l
      )
    );
  }

  async function saveEdits() {
    setSaving(true);
    try {
      await onUpdate(po.id, { lines });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatus() {
    setSaving(true);
    try {
      await onUpdate(po.id, { status: confirmState.status });
      setConfirmState({ open: false, status: null });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{po.po_number}</CardTitle>
              <Badge variant={PO_BADGE[po.status] || 'secondary'}>
                {po.status.replace('_', ' ')}
              </Badge>
              {po.generated_by_agent && (
                <Badge variant="info">
                  <Bot className="h-3 w-3" />
                  Low-Stock Agent Draft
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-[#787c87]">
              Supplier: <strong className="text-[#111318]">{po.suppliers?.name || 'Unassigned'}</strong>{' '}
              · Created {formatDate(po.created_at)}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-[#787c87]">Estimated Total</p>
            <p className="text-lg font-bold font-mono tabular-nums text-[#111318]">
              {formatCurrency(po.estimated_total, currency)}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#111318]/8 text-[#787c87]">
                  <th className="py-2 pr-4 font-medium">Product</th>
                  <th className="py-2 pr-4 font-medium">Quantity</th>
                  <th className="py-2 pr-4 font-medium">Est. Unit Price</th>
                  <th className="py-2 font-medium text-right">Est. Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111318]/6">
                {lines.map((line) => (
                  <tr key={line.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#111318]">
                      {line.inventory_items?.name || 'Item'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[#575b66]">
                      {editing ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            step="0.01"
                            className="h-7 w-24 text-xs"
                            value={line.quantity}
                            onChange={(e) => updateLineQty(line.id, e.target.value)}
                          />
                          <span className="text-[#787c87]">{line.unit}</span>
                        </div>
                      ) : (
                        <span>
                          {line.quantity} {line.unit}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[#575b66]">
                      {formatCurrency(line.estimated_unit_price, currency)}
                    </td>
                    <td className="py-2.5 font-semibold font-mono tabular-nums text-[#111318] text-right">
                      {formatCurrency(line.estimated_line_total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {po.notes && (
            <p className="rounded-lg border border-[#111318]/8 bg-[#FAF9F6] p-2.5 text-xs text-[#575b66]">
              {po.notes}
            </p>
          )}

          {isEditable && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111318]/8 pt-3">
              <p className="text-[11px] text-slate-400">
                Internal record only — ServePilot AI never sends orders externally.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {editing ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setLines(po.purchase_order_lines || []);
                        setEditing(false);
                      }}
                    >
                      Cancel Edit
                    </Button>
                    <Button size="sm" onClick={saveEdits} disabled={saving}>
                      <Save className="h-3.5 w-3.5" />
                      Save Quantities
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                      Edit Quantities
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-600"
                      onClick={() => setConfirmState({ open: true, status: 'cancelled' })}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Cancel PO
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => setConfirmState({ open: true, status: 'rejected' })}
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setConfirmState({ open: true, status: 'approved' })}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve PO
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((s) => ({ ...s, open }))}
        title={`Mark ${po.po_number} as ${confirmState.status}?`}
        description="This updates the internal purchase order status. No external supplier message will be sent."
        confirmLabel="Confirm"
        variant={confirmState.status === 'rejected' ? 'destructive' : 'default'}
        loading={saving}
        onConfirm={confirmStatus}
      />
    </>
  );
}
