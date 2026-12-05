'use client';

import { useCallback, useEffect, useState } from 'react';
import { ShoppingCart, Bot, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { PurchaseOrderCard } from '@/components/purchase-orders/PurchaseOrderCard';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { getCached, fetchWithCache, clearRestaurantCache } from '@/lib/utils/clientCache';

export default function PurchaseOrdersPage() {
  const { restaurant } = useRestaurant();
  const initialPO = getCached(restaurant?.id, 'purchase-orders');
  const [orders, setOrders] = useState(initialPO?.purchaseOrders || []);
  const [currency, setCurrency] = useState(initialPO?.currency || 'INR');
  const [loading, setLoading] = useState(!initialPO);
  const [scanning, setScanning] = useState(false);

  const load = useCallback(async () => {
    const hit = getCached(restaurant?.id, 'purchase-orders');
    if (hit) {
      setOrders(hit.purchaseOrders || []);
      setCurrency(hit.currency || 'INR');
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const data = await fetchWithCache(restaurant?.id, 'purchase-orders', '/api/purchase-orders');
      setOrders(data.purchaseOrders || []);
      setCurrency(data.currency || 'INR');
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [restaurant?.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRunLowStockAgent() {
    setScanning(true);
    try {
      const res = await fetch('/api/purchase-orders', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Low-stock scan failed');
      clearRestaurantCache(restaurant?.id);
      if (data.createdCount === 0) {
        toast.info(data.message || 'No low-stock items require replenishment.');
      } else {
        toast.success(`Low-Stock Agent generated ${data.createdCount} draft purchase order(s).`);
        await load();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setScanning(false);
    }
  }

  async function handleUpdatePO(poId, payload) {
    try {
      const res = await fetch(`/api/purchase-orders/${poId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update purchase order');
      toast.success('Purchase order updated');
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
            Purchase orders
          </h1>
          <p className="text-sm text-[#575b66]">
            Drafted replenishment orders based on Target stock minus Available stock
          </p>
        </div>
        <Button onClick={handleRunLowStockAgent} disabled={scanning}>
          {scanning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Bot className="h-4 w-4" />
          )}
          {scanning ? 'Scanning Inventory...' : 'Run Low-Stock Agent'}
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton cards={0} rows={5} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No purchase orders yet"
          description="Run the Low-Stock Agent to scan thresholds and draft internal purchase orders."
          action={
            <Button size="sm" onClick={handleRunLowStockAgent} disabled={scanning}>
              Run Low-Stock Agent
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((po) => (
            <PurchaseOrderCard
              key={po.id}
              po={po}
              currency={currency}
              onUpdate={handleUpdatePO}
            />
          ))}
        </div>
      )}
    </div>
  );
}
