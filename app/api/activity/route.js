import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const { supabase, restaurant } = await requireRestaurantContext(requestedId);

    const { data, error } = await supabase
      .from('agent_runs')
      .select('*, invoices(id, invoice_number)')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      runs: data || [],
      restaurantName: restaurant.name,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load agent activity' },
      { status: err.status || 500 }
    );
  }
}
