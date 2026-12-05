import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';

export async function GET(request) {
  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const ctx = await requireRestaurantContext(requestedId);

    return NextResponse.json({
      user: {
        id: ctx.user.id,
        email: ctx.user.email,
        full_name: ctx.profile?.full_name || ctx.user.email,
      },
      restaurant: ctx.restaurant,
      role: ctx.membership.role,
      restaurants: ctx.restaurants,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Unauthorized' },
      { status: err.status || 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { restaurant_id } = body;
    // requireRestaurantContext verifies membership before allowing switch
    const ctx = await requireRestaurantContext(restaurant_id);

    const { error } = await ctx.supabase
      .from('profiles')
      .update({ default_restaurant_id: ctx.restaurant.id })
      .eq('id', ctx.user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      restaurant: ctx.restaurant,
      role: ctx.membership.role,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Forbidden' },
      { status: err.status || 500 }
    );
  }
}
