'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PriceChangeBadge } from '@/components/shared/PriceChangeBadge';
import { FadeUp } from '@/components/shared/MotionPrimitives';
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils/format';
import { getCached, fetchWithCache } from '@/lib/utils/clientCache';

export default function DashboardPage() {
  const { restaurant } = useRestaurant();
  const cached = getCached(restaurant?.id, 'dashboard');
  const [data, setData] = useState(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let active = true;
    const hit = getCached(restaurant?.id, 'dashboard');
    if (hit) {
      setData(hit);
      setLoading(false);
    } else {
      setLoading(true);
    }

    async function load() {
      try {
        const json = await fetchWithCache(restaurant?.id, 'dashboard', '/api/dashboard');
        if (active) setData(json);
      } catch (err) {
        if (!hit) toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [restaurant?.id]);

  if (loading) {
    return <LoadingSkeleton cards={5} rows={6} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="Unable to load dashboard"
        description="Check your connection or sign in again."
      />
    );
  }

  const { kpis, charts, recentInvoices, pendingApprovals, recentAgentRuns } = data;
  const currency = data.restaurant?.currency || 'INR';
  const totalInvCount = Math.max(1, kpis.totalInventoryItems);

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeUp className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">
            {data.restaurant?.name || 'Overview'}
          </h1>
          <p className="text-sm text-[#575b66]">
            Invoice reconciliation, stock thresholds, and agent runs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/purchase-orders">
            <Button variant="outline" size="sm">
              Draft POs
            </Button>
          </Link>
          <Link href="/invoices/new">
            <Button size="sm">Process invoice</Button>
          </Link>
        </div>
      </FadeUp>

      {/* 4-Step Guided Flow */}
      <FadeUp delay={0.03} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/invoices/new"
          className="group rounded-xl border border-[#111318]/10 bg-white px-4 py-3.5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-[#0F766E]">
            <span>STEP 01</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
          <p className="mt-1 text-xs font-semibold text-[#111318]">Upload supplier invoice</p>
          <p className="mt-0.5 text-[11px] text-[#787c87]">PDF or photo → AI extracts lines</p>
        </Link>

        <Link
          href="/approvals"
          className="group rounded-xl border border-[#111318]/10 bg-white px-4 py-3.5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-[#0F766E]">
            <span>STEP 02</span>
            <span className="font-semibold text-amber-700">
              {kpis.pendingApprovalsCount} pending
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#111318]">Approve &amp; verify receipt</p>
          <p className="mt-0.5 text-[11px] text-[#787c87]">Review price spikes &amp; qty received</p>
        </Link>

        <Link
          href="/inventory"
          className="group rounded-xl border border-[#111318]/10 bg-white px-4 py-3.5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-[#0F766E]">
            <span>STEP 03</span>
            <span className="font-semibold text-[#111318]">
              {kpis.totalInventoryItems} SKUs
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#111318]">Inventory updates</p>
          <p className="mt-0.5 text-[11px] text-[#787c87]">Stock changes only after verification</p>
        </Link>

        <Link
          href="/purchase-orders"
          className="group rounded-xl border border-[#111318]/10 bg-white px-4 py-3.5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-[#0F766E]">
            <span>STEP 04</span>
            <span className="font-semibold text-red-700">
              {kpis.lowStockCount} low stock
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#111318]">Approve draft POs</p>
          <p className="mt-0.5 text-[11px] text-[#787c87]">Auto-calculated replenishment drafts</p>
        </Link>
      </FadeUp>

      {/* Stat Strip */}
      <FadeUp delay={0.05} className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <DashboardCard
          title="Inventory items"
          value={kpis.totalInventoryItems}
          subtitle="Tracked ingredients"
        />
        <DashboardCard
          title="Invoices processed"
          value={kpis.invoicesProcessed}
          subtitle="Extracted & structured"
        />
        <DashboardCard
          title="Pending approvals"
          value={kpis.pendingApprovalsCount}
          subtitle="Awaiting review"
          tone={kpis.pendingApprovalsCount > 0 ? 'warning' : 'success'}
        />
        <DashboardCard
          title="Low stock"
          value={kpis.lowStockCount}
          subtitle="Below min threshold"
          tone={kpis.lowStockCount > 0 ? 'danger' : 'success'}
        />
        <DashboardCard
          title="Monthly spend"
          value={formatCurrency(kpis.monthlyPurchaseExpenses, currency)}
          subtitle="Current month total"
          className="col-span-2 lg:col-span-1"
        />
      </FadeUp>

      {/* Primary Area Chart + Inventory Health */}
      <FadeUp delay={0.1} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Monthly purchase expenditure</CardTitle>
            <CardDescription>
              Aggregated from supplier invoices across the last 6 months
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.monthlyExpenditure}>
                  <defs>
                    <linearGradient id="spTealSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F766E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: '#787c87' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#787c87' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val, currency), 'Spend']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '0.5rem',
                      color: '#111318',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#0F766E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#spTealSpend)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Inventory health</CardTitle>
              <CardDescription>Threshold distribution</CardDescription>
            </div>
            <Link
              href="/inventory"
              className="text-xs font-medium text-[#0F766E] hover:underline"
            >
              View ledger
            </Link>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {charts.inventoryStatus.map((bucket) => {
              const pct = Math.round((bucket.count / totalInvCount) * 100);
              return (
                <div key={bucket.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111318]">{bucket.name}</span>
                    <span className="font-mono tabular-nums text-[#575b66]">
                      {bucket.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#f1f0ec]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: bucket.fill }}
                    />
                  </div>
                </div>
              );
            })}

            {data.lowStockItems?.length > 0 && (
              <div className="border-t border-[#111318]/8 pt-3 space-y-2">
                <p className="text-[11px] font-medium text-[#787c87]">Needs restock</p>
                {data.lowStockItems.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="text-[#111318] truncate">{item.name}</span>
                    <span className="font-mono tabular-nums text-amber-700 shrink-0">
                      {item.available_quantity}/{item.minimum_stock} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </FadeUp>

      {/* Operational Lists */}
      <FadeUp delay={0.15} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent invoices</CardTitle>
                <CardDescription>Latest supplier documents</CardDescription>
              </div>
              <Link
                href="/invoices"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
              >
                All invoices <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-[#111318]/6 pt-0">
              {recentInvoices.length === 0 ? (
                <EmptyState
                  title="No invoices yet"
                  description="Upload your first supplier invoice."
                />
              ) : (
                recentInvoices.map((inv) => (
                  <Link
                    key={inv.id}
                    href={`/invoices/${inv.id}`}
                    className="flex items-center justify-between py-3 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#111318]">
                        {inv.invoice_number || 'Pending number'}
                      </p>
                      <p className="truncate text-[11px] text-[#787c87]">
                        {inv.suppliers?.name || inv.extracted_supplier_name || 'Unknown'} ·{' '}
                        {formatDate(inv.invoice_date || inv.created_at)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-xs font-semibold font-mono tabular-nums text-[#111318]">
                        {formatCurrency(inv.grand_total, inv.currency || currency)}
                      </p>
                      <p className="text-[11px] text-[#575b66]">
                        {inv.status.replace('_', ' ')}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Pending approvals</CardTitle>
                <CardDescription>Price and match exceptions</CardDescription>
              </div>
              <Link
                href="/approvals"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
              >
                Review queue <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-[#111318]/6 pt-0">
              {pendingApprovals.length === 0 ? (
                <EmptyState
                  title="All caught up"
                  description="No flagged items awaiting manager review."
                />
              ) : (
                pendingApprovals.map((app) => (
                  <Link
                    key={app.id}
                    href="/approvals"
                    className="flex items-center justify-between gap-3 py-3 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#111318]">
                        {app.invoices?.invoice_number || 'Invoice item'}
                      </p>
                      <p className="text-[11px] text-[#575b66] truncate">
                        {app.mismatch_reason}
                      </p>
                    </div>
                    <PriceChangeBadge changePct={app.price_difference_pct} />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-5 h-fit">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Agent activity</CardTitle>
              <CardDescription>Traceable tool runs</CardDescription>
            </div>
            <Link
              href="/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
            >
              Full log <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-[#111318]/6 pt-0">
            {recentAgentRuns.length === 0 ? (
              <EmptyState
                title="No agent runs"
                description="Upload an invoice or scan stock to trigger the agent."
              />
            ) : (
              recentAgentRuns.map((run) => (
                <div key={run.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium font-mono text-[#111318]">
                      {run.action_name}()
                    </p>
                    <p className="text-[11px] text-[#787c87]">
                      {run.trigger_type} · {formatRelativeTime(run.created_at)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0 ${
                      run.status === 'success'
                        ? 'text-[#0F766E]'
                        : run.status === 'warning'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        run.status === 'success'
                          ? 'bg-[#0F766E]'
                          : run.status === 'warning'
                          ? 'bg-amber-600'
                          : 'bg-red-600'
                      }`}
                    />
                    {run.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </FadeUp>
    </div>
  );
}
