import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant, membership } = await requireRestaurantContext(requestedId);

    const { data: members } = await supabase
      .from('restaurant_members')
      .select('id, role, created_at, profiles(id, email, full_name)')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: true });

    return NextResponse.json({
      restaurant,
      role: membership.role,
      members: members || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load settings' },
      { status: err.status || 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(
      requestedId,
      ['Owner', 'Admin']
    );

    const body = await request.json();
    const updates = {};
    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.location !== undefined) updates.location = body.location;
    if (body.address !== undefined) updates.address = body.address;
    if (body.gstin !== undefined) updates.gstin = body.gstin;
    if (body.currency !== undefined) updates.currency = body.currency;
    if (body.price_change_threshold_pct !== undefined) {
      updates.price_change_threshold_pct = Number(body.price_change_threshold_pct);
    }
    if (body.auto_draft_po !== undefined) {
      updates.auto_draft_po = Boolean(body.auto_draft_po);
    }

    const { data, error } = await supabase
      .from('restaurants')
      .update(updates)
      .eq('id', restaurant.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ restaurant: data });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to save settings' },
      { status: err.status || 500 }
    );
  }
}
