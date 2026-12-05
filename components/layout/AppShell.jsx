'use client';

import { useState } from 'react';
import { RestaurantProvider, useRestaurant } from '@/hooks/useRestaurant';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';

function ShellInner({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { restaurant, role } = useRestaurant();

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111318]">
      <Sidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        restaurantName={restaurant?.name}
        role={role}
      />
      <div className="lg:pl-60 flex min-h-screen flex-col">
        <Topbar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }) {
  return (
    <RestaurantProvider>
      <ShellInner>{children}</ShellInner>
    </RestaurantProvider>
  );
}
