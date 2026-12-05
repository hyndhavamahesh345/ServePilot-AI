import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { normalizeProductName } from '@/lib/matching/inventoryMatcher';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { data, error } = await supabase
      .from('inventory_items')
      .select('*, suppliers(id, name)')
      .eq('restaurant_id', restaurant.id)
      .order('name', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      items: data || [],
      currency: restaurant.currency || 'INR',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load inventory' },
      { status: err.status || 500 }
    );
  }
}

export async function POST(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, user, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json();
    const {
      name,
      category = 'General',
      unit = 'kg',
      available_quantity = 0,
      minimum_stock = 10,
      target_stock = 30,
      last_purchase_price = 0,
      preferred_supplier_id = null,
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
    }

    const normalized_name = normalizeProductName(name) || name.trim().toLowerCase();

    const { data: item, error } = await supabase
      .from('inventory_items')
      .insert({
        restaurant_id: restaurant.id,
        name: name.trim(),
        normalized_name,
        category,
        unit,
        available_quantity: Number(available_quantity || 0),
        minimum_stock: Number(minimum_stock || 0),
        target_stock: Number(target_stock || 0),
        last_purchase_price: Number(last_purchase_price || 0),
        preferred_supplier_id: preferred_supplier_id || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Record initial stock movement if starting quantity > 0
    if (Number(available_quantity) > 0) {
      await supabase.from('stock_movements').insert({
        restaurant_id: restaurant.id,
        inventory_item_id: item.id,
        movement_type: 'adjustment',
        quantity_delta: Number(available_quantity),
        unit_cost: Number(last_purchase_price || 0),
        reference_type: 'manual_create',
        reference_id: item.id,
        idempotency_key: `init:${item.id}`,
        notes: 'Initial inventory baseline',
        created_by: user.id,
      });
    }

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to add inventory item' },
      { status: err.status || 500 }
    );
  }
}
