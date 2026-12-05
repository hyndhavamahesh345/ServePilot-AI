import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select('*, suppliers(*)')
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .single();

    if (error || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const [linesRes, approvalsRes, receiptRes] = await Promise.all([
      supabase
        .from('invoice_lines')
        .select('*, inventory_items(id, name, unit, last_purchase_price, available_quantity)')
        .eq('invoice_id', id)
        .eq('restaurant_id', restaurant.id)
        .order('line_index', { ascending: true }),
      supabase
        .from('approvals')
        .select('*')
        .eq('invoice_id', id)
        .eq('restaurant_id', restaurant.id),
      supabase
        .from('goods_receipts')
        .select('*, receipt_lines(*)')
        .eq('invoice_id', id)
        .eq('restaurant_id', restaurant.id)
        .maybeSingle(),
    ]);

    let signedUrl = null;
    if (invoice.file_path) {
      const { data: urlData } = await supabase.storage
        .from('invoices')
        .createSignedUrl(invoice.file_path, 300);
      signedUrl = urlData?.signedUrl || null;
    }

    return NextResponse.json({
      invoice,
      lines: linesRes.data || [],
      approvals: approvalsRes.data || [],
      goodsReceipt: receiptRes.data || null,
      signedUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load invoice' },
      { status: err.status || 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin']
    );

    const { data: existing } = await supabase
      .from('invoices')
      .select('id, file_path')
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    if (existing.file_path) {
      await supabase.storage.from('invoices').remove([existing.file_path]);
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)
      .eq('restaurant_id', restaurant.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to delete invoice' },
      { status: err.status || 500 }
    );
  }
}
