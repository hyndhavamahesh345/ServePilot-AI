import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';

    let query = supabase
      .from('approvals')
      .select(`
        *,
        invoices(id, invoice_number, invoice_date, currency, extracted_supplier_name, suppliers(name)),
        invoice_lines(id, raw_description, quantity, unit, unit_price, discrepancy_flags),
        proposed_item:inventory_items!approvals_proposed_inventory_item_id_fkey(id, name, unit, last_purchase_price),
        approved_item:inventory_items!approvals_approved_inventory_item_id_fkey(id, name, unit)
      `)
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const [approvalsRes, inventoryRes] = await Promise.all([
      query,
      supabase
        .from('inventory_items')
        .select('id, name, unit, last_purchase_price')
        .eq('restaurant_id', restaurant.id)
        .order('name', { ascending: true }),
    ]);

    if (approvalsRes.error) {
      return NextResponse.json({ error: approvalsRes.error.message }, { status: 400 });
    }

    return NextResponse.json({
      approvals: approvalsRes.data || [],
      inventoryItems: inventoryRes.data || [],
      thresholdPct: Number(restaurant.price_change_threshold_pct ?? 10),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load approvals' },
      { status: err.status || 500 }
    );
  }
}
