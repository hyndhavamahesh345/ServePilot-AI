import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { calculateStockRequirements } from '@/lib/inventory/stockCalculator';
import { recordAgentActivity } from '@/lib/agent/activity';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { data, error } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        suppliers(id, name),
        purchase_order_lines(*, inventory_items(id, name, unit))
      `)
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      purchaseOrders: data || [],
      currency: restaurant.currency || 'INR',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load purchase orders' },
      { status: err.status || 500 }
    );
  }
}

/**
 * Runs the Low-Stock Agent to scan inventory and generate internal PO drafts.
 * Never sends orders to external suppliers.
 */
export async function POST(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, user, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const { data: inventoryItems, error: invErr } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('restaurant_id', restaurant.id);

    if (invErr) {
      return NextResponse.json({ error: invErr.message }, { status: 400 });
    }

    const { lowStockItems, draftGroups } = calculateStockRequirements(inventoryItems || []);

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      triggerType: 'low_stock_scan',
      actionName: 'calculate_stock_requirements',
      inputPayload: { total_items_scanned: (inventoryItems || []).length },
      resultPayload: {
        low_stock_count: lowStockItems.length,
        draft_groups: draftGroups.length,
      },
      status: lowStockItems.length > 0 ? 'warning' : 'success',
    });

    if (draftGroups.length === 0) {
      return NextResponse.json({
        createdCount: 0,
        message: 'All inventory items are above minimum thresholds.',
      });
    }

    const createdPOs = [];
    for (const group of draftGroups) {
      const poNumber = `PO-${restaurant.slug.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;

      const { data: po, error: poErr } = await supabase
        .from('purchase_orders')
        .insert({
          restaurant_id: restaurant.id,
          supplier_id: group.supplier_id,
          po_number: poNumber,
          status: 'draft',
          estimated_total: group.estimated_total,
          notes: `AI Low-Stock Agent draft for ${group.lines.map((l) => l.name).join(', ')}`,
          generated_by_agent: true,
          created_by: user.id,
        })
        .select()
        .single();

      if (poErr) continue;

      const linesPayload = group.lines.map((l) => ({
        restaurant_id: restaurant.id,
        purchase_order_id: po.id,
        inventory_item_id: l.inventory_item_id,
        quantity: l.required_quantity,
        unit: l.unit,
        estimated_unit_price: l.estimated_unit_price,
        estimated_line_total: l.estimated_line_total,
      }));

      await supabase.from('purchase_order_lines').insert(linesPayload);
      createdPOs.push(po);

      await recordAgentActivity(supabase, {
        restaurantId: restaurant.id,
        triggerType: 'low_stock_scan',
        actionName: 'create_purchase_order_draft',
        inputPayload: { supplier_id: group.supplier_id, item_count: group.lines.length },
        resultPayload: { po_id: po.id, po_number: po.po_number, estimated_total: po.estimated_total },
        status: 'success',
      });
    }

    return NextResponse.json({
      createdCount: createdPOs.length,
      purchaseOrders: createdPOs,
    }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to generate purchase order drafts' },
      { status: err.status || 500 }
    );
  }
}
