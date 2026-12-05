import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { recordAgentActivity } from '@/lib/agent/activity';

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, user, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json();
    const { status, notes, lines } = body;

    const updates = {};
    if (status) {
      if (!['draft', 'pending_approval', 'approved', 'rejected', 'cancelled'].includes(status)) {
        return NextResponse.json({ error: 'Invalid PO status' }, { status: 400 });
      }
      updates.status = status;
      if (status === 'approved') {
        updates.approved_by = user.id;
        updates.approved_at = new Date().toISOString();
      }
    }
    if (notes !== undefined) updates.notes = notes;

    if (Array.isArray(lines)) {
      let newTotal = 0;
      for (const line of lines) {
        const qty = Number(line.quantity || 0);
        const unitPrice = Number(line.estimated_unit_price || 0);
        const lineTotal = Number((qty * unitPrice).toFixed(2));
        newTotal += lineTotal;

        await supabase
          .from('purchase_order_lines')
          .update({
            quantity: qty,
            estimated_unit_price: unitPrice,
            estimated_line_total: lineTotal,
          })
          .eq('id', line.id)
          .eq('purchase_order_id', id)
          .eq('restaurant_id', restaurant.id);
      }
      updates.estimated_total = Number(newTotal.toFixed(2));
    }

    const { data: po, error } = await supabase
      .from('purchase_orders')
      .update(updates)
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      triggerType: 'purchase_order_review',
      actionName: status ? `po_${status}` : 'po_updated',
      inputPayload: { po_id: id, status },
      resultPayload: { po_number: po.po_number, estimated_total: po.estimated_total },
      status: 'success',
    });

    return NextResponse.json({ purchaseOrder: po });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update purchase order' },
      { status: err.status || 500 }
    );
  }
}
