import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { validateInvoiceFile } from '@/lib/validations/invoice';
import { recordAgentActivity } from '@/lib/agent/activity';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const supplierId = searchParams.get('supplier_id') || '';
    const status = searchParams.get('status') || '';

    let query = supabase
      .from('invoices')
      .select('*, suppliers(id, name)')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false });

    if (supplierId) {
      query = query.eq('supplier_id', supplierId);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (q) {
      query = query.or(
        `invoice_number.ilike.%${q}%,extracted_supplier_name.ilike.%${q}%,file_name.ilike.%${q}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ invoices: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch invoices' },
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

    const formData = await request.formData();
    const file = formData.get('file');
    const supplierId = formData.get('supplier_id') || null;

    const validation = validateInvoiceFile(file);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Verify supplier belongs to this restaurant if provided
    if (supplierId) {
      const { data: sup } = await supabase
        .from('suppliers')
        .select('id')
        .eq('id', supplierId)
        .eq('restaurant_id', restaurant.id)
        .single();
      if (!sup) {
        return NextResponse.json(
          { error: 'Selected supplier does not belong to this restaurant.' },
          { status: 403 }
        );
      }
    }

    const safeName = (file.name || 'invoice').replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${restaurant.id}/${crypto.randomUUID()}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from('invoices')
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: invoice, error: insertError } = await supabase
      .from('invoices')
      .insert({
        restaurant_id: restaurant.id,
        supplier_id: supplierId || null,
        uploaded_by: user.id,
        status: 'uploaded',
        file_path: storagePath,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
      })
      .select()
      .single();

    if (insertError) {
      await supabase.storage.from('invoices').remove([storagePath]);
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: invoice.id,
      triggerType: 'invoice_upload',
      actionName: 'invoice_uploaded',
      inputPayload: { file_name: file.name, file_size: file.size, file_type: file.type },
      resultPayload: { invoice_id: invoice.id, storage_path: storagePath },
      status: 'success',
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to upload invoice' },
      { status: err.status || 500 }
    );
  }
}
