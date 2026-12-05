import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { normalizeProductName } from '@/lib/matching/inventoryMatcher';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const [itemRes, movementsRes, purchasesRes] = await Promise.all([
      supabase
        .from('inventory_items')
        .select('*, suppliers(id, name)')
        .eq('id', id)
        .eq('restaurant_id', restaurant.id)
        .single(),
      supabase
        .from('stock_movements')
        .select('*')
        .eq('inventory_item_id', id)
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('invoice_lines')
        .select('id, raw_description, quantity, unit, unit_price, price_change_pct, created_at, invoices(id, invoice_number, invoice_date, suppliers(name))')
        .eq('matched_inventory_item_id', id)
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (itemRes.error || !itemRes.data) {
      return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 });
    }

    return NextResponse.json({
      item: itemRes.data,
      movements: movementsRes.data || [],
      purchases: purchasesRes.data || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load inventory details' },
      { status: err.status || 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json();
    const updates = {};
    if (body.name !== undefined) {
      updates.name = body.name.trim();
      updates.normalized_name = normalizeProductName(body.name) || body.name.trim().toLowerCase();
    }
    if (body.category !== undefined) updates.category = body.category;
    if (body.unit !== undefined) updates.unit = body.unit;
    if (body.minimum_stock !== undefined) updates.minimum_stock = Number(body.minimum_stock);
    if (body.target_stock !== undefined) updates.target_stock = Number(body.target_stock);
    if (body.last_purchase_price !== undefined) {
      updates.last_purchase_price = Number(body.last_purchase_price);
    }
    if (body.preferred_supplier_id !== undefined) {
      updates.preferred_supplier_id = body.preferred_supplier_id || null;
    }

    const { data, error } = await supabase
      .from('inventory_items')
      .update(updates)
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update inventory item' },
      { status: err.status || 500 }
    );
  }
}
