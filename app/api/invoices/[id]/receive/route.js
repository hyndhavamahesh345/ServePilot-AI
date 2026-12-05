import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { recordAgentActivity } from '@/lib/agent/activity';

/**
 * Verifies goods receipt for clean/approved invoice lines and records stock_movements idempotently.
 */
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, user, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json().catch(() => ({}));
    const receivedLines = body.lines || [];

    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const { data: pendingApprovals } = await supabase
      .from('approvals')
      .select('id')
      .eq('invoice_id', id)
      .eq('restaurant_id', restaurant.id)
      .eq('status', 'pending');

    if (pendingApprovals && pendingApprovals.length > 0) {
      return NextResponse.json(
        { error: 'Resolve all pending approvals before finalizing goods receipt.' },
        { status: 400 }
      );
    }

    const { data: lines } = await supabase
      .from('invoice_lines')
      .select('*')
      .eq('invoice_id', id)
      .eq('restaurant_id', restaurant.id);

    // Create or update goods_receipt
    const { data: receipt, error: recErr } = await supabase
      .from('goods_receipts')
      .upsert(
        {
          restaurant_id: restaurant.id,
          invoice_id: id,
          verified_by: user.id,
          status: 'verified',
          verified_at: new Date().toISOString(),
        },
        { onConflict: 'restaurant_id,invoice_id' }
      )
      .select()
      .single();

    if (recErr) {
      return NextResponse.json({ error: recErr.message }, { status: 400 });
    }

    let movementsCreated = 0;
    for (const line of lines || []) {
      if (!line.matched_inventory_item_id) continue;
      const override = receivedLines.find((r) => r.invoice_line_id === line.id);
      const qty = Number(override?.received_quantity ?? line.quantity ?? 0);
      if (qty <= 0) continue;

      await supabase.from('receipt_lines').upsert(
        {
          restaurant_id: restaurant.id,
          goods_receipt_id: receipt.id,
          invoice_line_id: line.id,
          inventory_item_id: line.matched_inventory_item_id,
          billed_quantity: Number(line.quantity ?? 0),
          received_quantity: qty,
          unit: line.unit || 'kg',
          is_verified: true,
        },
        { onConflict: 'goods_receipt_id,invoice_line_id' }
      );

      const idempotencyKey = `receipt:${receipt.id}:line:${line.id}`;
      const { data: existingMov } = await supabase
        .from('stock_movements')
        .select('id')
        .eq('restaurant_id', restaurant.id)
        .eq('idempotency_key', idempotencyKey)
        .maybeSingle();

      if (!existingMov) {
        const { error: movErr } = await supabase.from('stock_movements').insert({
          restaurant_id: restaurant.id,
          inventory_item_id: line.matched_inventory_item_id,
          movement_type: 'receipt',
          quantity_delta: qty,
          unit_cost: line.unit_price,
          reference_type: 'goods_receipt',
          reference_id: receipt.id,
          idempotency_key: idempotencyKey,
          notes: `Verified receipt for invoice ${invoice.invoice_number || invoice.file_name}`,
          created_by: user.id,
        });

        if (!movErr) {
          const { data: invItem } = await supabase
            .from('inventory_items')
            .select('available_quantity')
            .eq('id', line.matched_inventory_item_id)
            .single();

          if (invItem) {
            await supabase
              .from('inventory_items')
              .update({
                available_quantity: Number(invItem.available_quantity) + qty,
                ...(line.unit_price ? { last_purchase_price: line.unit_price } : {}),
              })
              .eq('id', line.matched_inventory_item_id);
          }
          movementsCreated += 1;
        }
      }
    }

    await supabase
      .from('invoices')
      .update({ status: 'approved' })
      .eq('id', id)
      .eq('restaurant_id', restaurant.id);

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: id,
      triggerType: 'goods_receipt',
      actionName: 'verify_goods_receipt',
      resultPayload: { receipt_id: receipt.id, movements_created: movementsCreated },
      status: 'success',
    });

    return NextResponse.json({ receipt, movementsCreated });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to verify goods receipt' },
      { status: err.status || 500 }
    );
  }
}
