'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, Upload, LogOut, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/hooks/useRestaurant';
import { Button } from '@/components/ui/button';

export function Topbar({ onMenuClick }) {
  const router = useRouter();
  const { user, restaurant, restaurants, switchRestaurant } = useRestaurant();

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success('Signed out');
      router.push('/login');
      router.refresh();
    } catch (err) {
      toast.error(err.message || 'Sign out failed');
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#111318]/8 bg-[#FAF9F6]/90 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden rounded-lg p-2 text-[#575b66] hover:bg-[#111318]/5 cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} />
        </button>

        {restaurants.length > 1 ? (
          <select
            aria-label="Switch restaurant"
            value={restaurant?.id || ''}
            onChange={(e) => switchRestaurant(e.target.value)}
            className="h-8 rounded-lg border border-[#111318]/12 bg-white px-2.5 text-xs font-medium text-[#111318] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.role})
              </option>
            ))}
          </select>
        ) : (
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#575b66]">
            <span className="font-medium text-[#111318]">
              {restaurant?.name || 'Workspace'}
            </span>
            {restaurant?.location && (
              <span className="text-[#787c87]">· {restaurant.location}</span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link href="/invoices/new">
          <Button size="sm" className="gap-1.5">
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Upload invoice</span>
            <span className="sm:hidden">Upload</span>
          </Button>
        </Link>

        <Link
          href="/approvals"
          className="rounded-lg p-2 text-[#575b66] hover:bg-[#111318]/5 hover:text-[#111318] transition-colors"
          title="Pending approvals"
        >
          <Bell className="h-4 w-4" strokeWidth={1.5} />
        </Link>

        <div className="hidden md:flex flex-col items-end text-right pl-3 border-l border-[#111318]/10">
          <span className="text-xs font-medium text-[#111318] leading-tight">
            {user?.full_name || 'Manager'}
          </span>
          <span className="text-[11px] text-[#787c87] leading-tight">
            {user?.email || ''}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleSignOut}
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4 text-[#575b66]" strokeWidth={1.5} />
        </Button>
      </div>
    </header>
  );
}
