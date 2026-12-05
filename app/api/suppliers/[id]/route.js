import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const [supRes, invoicesRes] = await Promise.all([
      supabase
        .from('suppliers')
        .select('*')
        .eq('id', id)
        .eq('restaurant_id', restaurant.id)
        .single(),
      supabase
        .from('invoices')
        .select('id, invoice_number, invoice_date, grand_total, status, currency, invoice_lines(id, raw_description, quantity, unit, unit_price)')
        .eq('supplier_id', id)
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false }),
    ]);

    if (supRes.error || !supRes.data) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    }

    return NextResponse.json({
      supplier: supRes.data,
      invoices: invoicesRes.data || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load supplier' },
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
    const { data, error } = await supabase
      .from('suppliers')
      .update({
        name: body.name?.trim(),
        contact_name: body.contact_name ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        gstin: body.gstin ?? null,
        payment_terms: body.payment_terms ?? 'Net 15',
      })
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ supplier: data });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update supplier' },
      { status: err.status || 500 }
    );
  }
}
