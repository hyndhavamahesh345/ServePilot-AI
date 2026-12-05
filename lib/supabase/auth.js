import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Verifies the authenticated user and resolves their active restaurant membership.
 * Never trusts a frontend-supplied restaurant_id without verifying membership in DB.
 *
 * @param {string|null} [requestedRestaurantId]
 * @param {string[]} [allowedRoles]
 * @returns {Promise<{
 *   supabase: any,
 *   user: any,
 *   profile: any,
 *   restaurant: any,
 *   membership: any,
 *   restaurants: any[]
 * }>}
 */
export async function requireRestaurantContext(requestedRestaurantId = null, allowedRoles = null) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    const err = new Error('Unauthorized: Authentication required.');
    err.status = 401;
    throw err;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const { data: memberships, error: memError } = await supabase
    .from('restaurant_members')
    .select('id, role, restaurant_id, restaurants(*)')
    .eq('user_id', user.id);

  if (memError || !memberships || memberships.length === 0) {
    const err = new Error('Forbidden: User is not assigned to any restaurant.');
    err.status = 403;
    throw err;
  }

  let activeMembership = null;
  if (requestedRestaurantId) {
    activeMembership = memberships.find((m) => m.restaurant_id === requestedRestaurantId);
    if (!activeMembership) {
      const err = new Error('Forbidden: User does not belong to the requested restaurant.');
      err.status = 403;
      throw err;
    }
  } else if (profile?.default_restaurant_id) {
    activeMembership =
      memberships.find((m) => m.restaurant_id === profile.default_restaurant_id) ||
      memberships[0];
  } else {
    activeMembership = memberships[0];
  }

  if (allowedRoles && !allowedRoles.includes(activeMembership.role)) {
    const err = new Error(
      `Forbidden: Role "${activeMembership.role}" lacks required permissions.`
    );
    err.status = 403;
    throw err;
  }

  return {
    supabase,
    user,
    profile,
    restaurant: activeMembership.restaurants,
    membership: {
      id: activeMembership.id,
      role: activeMembership.role,
      restaurant_id: activeMembership.restaurant_id,
    },
    restaurants: memberships.map((m) => ({
      ...m.restaurants,
      role: m.role,
    })),
  };
}
