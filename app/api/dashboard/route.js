import { NextResponse } from 'next/server';
import { format, subMonths, startOfMonth } from 'date-fns';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const [
      inventoryRes,
      invoicesRes,
      approvalsRes,
      agentRunsRes,
    ] = await Promise.all([
      supabase
        .from('inventory_items')
        .select('id, name, category, available_quantity, minimum_stock, unit, last_purchase_price')
        .eq('restaurant_id', restaurant.id),
      supabase
        .from('invoices')
        .select('id, invoice_number, invoice_date, grand_total, currency, status, extracted_supplier_name, created_at, suppliers(name)')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('approvals')
        .select('id, mismatch_reason, previous_price, new_price, price_difference_pct, status, created_at, invoices(invoice_number)')
        .eq('restaurant_id', restaurant.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('agent_runs')
        .select('id, action_name, trigger_type, status, duration_ms, estimated_cost_usd, created_at, result_payload')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false })
        .limit(6),
    ]);

    const inventory = inventoryRes.data || [];
    const invoices = invoicesRes.data || [];
    const pendingApprovals = approvalsRes.data || [];
    const recentAgentRuns = agentRunsRes.data || [];

    // KPIs computed deterministically from Supabase rows
    const totalInventoryItems = inventory.length;
    const invoicesProcessed = invoices.filter((i) =>
      ['extracted', 'needs_review', 'approved', 'rejected'].includes(i.status)
    ).length;

    const lowStockItems = inventory.filter(
      (item) => Number(item.available_quantity) <= Number(item.minimum_stock)
    );
    const outOfStockCount = inventory.filter((item) => Number(item.available_quantity) <= 0).length;
    const healthyStockCount = inventory.length - lowStockItems.length;

    const now = new Date();
    const currentMonthKey = format(now, 'yyyy-MM');
    const monthlyPurchaseExpenses = invoices
      .filter((inv) => {
        const dt = inv.invoice_date || inv.created_at;
        return dt && String(dt).startsWith(currentMonthKey) && inv.status !== 'rejected' && inv.status !== 'failed';
      })
      .reduce((sum, inv) => sum + Number(inv.grand_total || 0), 0);

    // Monthly purchase expenditure chart (last 6 months)
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const mDate = startOfMonth(subMonths(now, i));
      const key = format(mDate, 'yyyy-MM');
      months.push({
        month: format(mDate, 'MMM'),
        key,
        amount: 0,
      });
    }

    for (const inv of invoices) {
      if (inv.status === 'rejected' || inv.status === 'failed') continue;
      const dt = inv.invoice_date || inv.created_at;
      if (!dt) continue;
      const key = String(dt).slice(0, 7);
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.amount += Number(inv.grand_total || 0);
      }
    }

    const inventoryStatusChart = [
      { name: 'Healthy', count: healthyStockCount, fill: '#0d9488' },
      { name: 'Low Stock', count: Math.max(0, lowStockItems.length - outOfStockCount), fill: '#f59e0b' },
      { name: 'Out of Stock', count: outOfStockCount, fill: '#ef4444' },
    ];

    return NextResponse.json({
      restaurant,
      kpis: {
        totalInventoryItems,
        invoicesProcessed,
        pendingApprovalsCount: pendingApprovals.length,
        lowStockCount: lowStockItems.length,
        monthlyPurchaseExpenses,
      },
      charts: {
        monthlyExpenditure: months.map(({ month, amount }) => ({
          month,
          amount: Number(amount.toFixed(2)),
        })),
        inventoryStatus: inventoryStatusChart,
      },
      recentInvoices: invoices.slice(0, 5),
      pendingApprovals,
      recentAgentRuns,
      lowStockItems: lowStockItems.slice(0, 5),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load dashboard' },
      { status: err.status || 500 }
    );
  }
}
