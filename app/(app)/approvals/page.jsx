'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckSquare, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { ApprovalCard } from '@/components/approvals/ApprovalCard';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { getCached, fetchWithCache, clearRestaurantCache } from '@/lib/utils/clientCache';

export default function ApprovalsPage() {
  const { restaurant } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState('pending');
  const initialApp = getCached(restaurant?.id, `approvals:${statusFilter}`);

  const [approvals, setApprovals] = useState(initialApp?.approvals || []);
  const [inventoryItems, setInventoryItems] = useState(initialApp?.inventoryItems || []);
  const [thresholdPct, setThresholdPct] = useState(initialApp?.thresholdPct ?? 10);
  const [loading, setLoading] = useState(!initialApp);

  const load = useCallback(async () => {
    const key = `approvals:${statusFilter}`;
    const hit = getCached(restaurant?.id, key);
    if (hit) {
      setApprovals(hit.approvals || []);
      setInventoryItems(hit.inventoryItems || []);
      setThresholdPct(hit.thresholdPct ?? 10);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const data = await fetchWithCache(restaurant?.id, key, `/api/approvals${qs}`);
      setApprovals(data.approvals || []);
      setInventoryItems(data.inventoryItems || []);
      setThresholdPct(data.thresholdPct ?? 10);
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, restaurant?.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(approvalId, payload) {
    try {
      const res = await fetch(`/api/approvals/${approvalId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Action failed');

      clearRestaurantCache(restaurant?.id);
      if (data.result?.already_processed) {
        toast.info('This approval was already processed (duplicate prevented).');
      } else if (payload.action === 'approve') {
        toast.success(
          data.result?.stock_updated
            ? 'Approved and stock movement recorded.'
            : 'Approved (no stock movement recorded).'
        );
      } else {
        toast.success('Item rejected; inventory values preserved.');
      }
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">
            Approvals &amp; goods receipt
          </h1>
          <p className="text-sm text-[#575b66]">
            Review flagged price spikes, unknown products, and verify received quantities
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-[#111318]/10 bg-white p-1">
          {['pending', 'approved', 'rejected', ''].map((st) => (
            <Button
              key={st || 'all'}
              size="sm"
              variant={statusFilter === st ? 'default' : 'ghost'}
              onClick={() => setStatusFilter(st)}
            >
              {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All'}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton cards={0} rows={5} />
      ) : approvals.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={`No ${statusFilter || ''} approvals`}
          description="Flagged invoice line items will appear here for manager verification."
          action={
            statusFilter === 'pending' ? (
              <Link href="/inventory">
                <Button size="sm" variant="outline">
                  View Inventory
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          {approvals.map((app) => (
            <ApprovalCard
              key={app.id}
              approval={app}
              inventoryItems={inventoryItems}
              thresholdPct={thresholdPct}
              onAction={handleAction}
            />
          ))}
        </div>
      )}
    </div>
  );
}
