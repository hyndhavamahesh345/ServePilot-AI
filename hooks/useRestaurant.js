'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { prefetchAllTabs, clearRestaurantCache } from '@/lib/utils/clientCache';

const RestaurantContext = createContext({
  user: null,
  restaurant: null,
  role: null,
  restaurants: [],
  loading: true,
  refresh: async () => {},
  switchRestaurant: async () => {},
});

export function RestaurantProvider({ children }) {
  const router = useRouter();
  const [state, setState] = useState({
    user: null,
    restaurant: null,
    role: null,
    restaurants: [],
    loading: true,
  });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/context', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to load workspace context');
      }
      const data = await res.json();
      setState({
        user: data.user,
        restaurant: data.restaurant,
        role: data.role,
        restaurants: data.restaurants || [],
        loading: false,
      });
      if (data.restaurant?.id) {
        prefetchAllTabs(data.restaurant.id);
      }
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false }));
      toast.error(err.message);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchRestaurant = useCallback(
    async (restaurantId) => {
      try {
        const res = await fetch('/api/context', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restaurant_id: restaurantId }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Cannot switch restaurant');
        }
        clearRestaurantCache();
        await refresh();
        router.refresh();
        toast.success('Switched restaurant workspace');
      } catch (err) {
        toast.error(err.message);
      }
    },
    [refresh, router]
  );

  return (
    <RestaurantContext.Provider value={{ ...state, refresh, switchRestaurant }}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  return useContext(RestaurantContext);
}
