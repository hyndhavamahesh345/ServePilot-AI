import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const [supRes, itemsRes, invRes] = await Promise.all([
      supabase
        .from('suppliers')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('name', { ascending: true }),
      supabase
        .from('inventory_items')
        .select('id, name, unit, preferred_supplier_id, last_purchase_price')
        .eq('restaurant_id', restaurant.id),
      supabase
        .from('invoices')
        .select('id, supplier_id, invoice_number, invoice_date, grand_total, created_at')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false }),
    ]);

    if (supRes.error) {
      return NextResponse.json({ error: supRes.error.message }, { status: 400 });
    }

    const items = itemsRes.data || [];
    const invoices = invRes.data || [];

    const enriched = (supRes.data || []).map((sup) => {
      const suppliedProducts = items.filter((i) => i.preferred_supplier_id === sup.id);
      const supInvoices = invoices.filter((inv) => inv.supplier_id === sup.id);
      return {
        ...sup,
        suppliedProducts,
        lastInvoice: supInvoices[0] || null,
        invoiceCount: supInvoices.length,
      };
    });

    return NextResponse.json({ suppliers: enriched });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load suppliers' },
      { status: err.status || 500 }
    );
  }
}

export async function POST(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin', 'Manager']
    );

    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Supplier name is required.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        restaurant_id: restaurant.id,
        name: body.name.trim(),
        contact_name: body.contact_name || null,
        email: body.email || null,
        phone: body.phone || null,
        address: body.address || null,
        gstin: body.gstin || null,
        payment_terms: body.payment_terms || 'Net 15',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ supplier: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to create supplier' },
      { status: err.status || 500 }
    );
  }
}
