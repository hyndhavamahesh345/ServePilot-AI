import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { recordAgentActivity } from '@/lib/agent/activity';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, user, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json();
    const {
      action,
      approved_inventory_item_id = null,
      received_quantity = null,
      verify_receipt = true,
      review_comment = '',
    } = body;

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action. Use approve or reject.' }, { status: 400 });
    }

    // Fetch approval to get invoice_id for status rollup
    const { data: approvalRow } = await supabase
      .from('approvals')
      .select('id, invoice_id')
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .single();

    if (!approvalRow) {
      return NextResponse.json({ error: 'Approval record not found' }, { status: 404 });
    }

    let rpcResult;
    if (action === 'approve') {
      const { data, error } = await supabase.rpc('approve_invoice_line_atomic', {
        p_restaurant_id: restaurant.id,
        p_approval_id: id,
        p_approved_inventory_item_id: approved_inventory_item_id || null,
        p_received_quantity:
          received_quantity !== null && received_quantity !== ''
            ? Number(received_quantity)
            : null,
        p_verify_receipt: Boolean(verify_receipt),
        p_review_comment: review_comment || null,
        p_actor_id: user.id,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      rpcResult = data;
    } else {
      const { data, error } = await supabase.rpc('reject_invoice_line_atomic', {
        p_restaurant_id: restaurant.id,
        p_approval_id: id,
        p_review_comment: review_comment || 'Rejected by manager',
        p_actor_id: user.id,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      rpcResult = data;
    }

    // Rollup invoice status if all approvals for this invoice are resolved
    const { data: remainingPending } = await supabase
      .from('approvals')
      .select('id')
      .eq('invoice_id', approvalRow.invoice_id)
      .eq('restaurant_id', restaurant.id)
      .eq('status', 'pending');

    if (remainingPending && remainingPending.length === 0) {
      const { data: allForInv } = await supabase
        .from('approvals')
        .select('status')
        .eq('invoice_id', approvalRow.invoice_id)
        .eq('restaurant_id', restaurant.id);

      const allRejected = (allForInv || []).every((a) => a.status === 'rejected');
      await supabase
        .from('invoices')
        .update({ status: allRejected ? 'rejected' : 'approved' })
        .eq('id', approvalRow.invoice_id)
        .eq('restaurant_id', restaurant.id);
    }

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: approvalRow.invoice_id,
      triggerType: 'manager_review',
      actionName: action === 'approve' ? 'manager_approved' : 'manager_rejected',
      inputPayload: { approval_id: id, verify_receipt },
      resultPayload: rpcResult || {},
      status: 'success',
    });

    return NextResponse.json({ result: rpcResult });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Approval action failed' },
      { status: err.status || 500 }
    );
  }
}
