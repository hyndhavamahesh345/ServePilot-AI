'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileText,
  Package,
  CheckSquare,
  Truck,
  ShoppingCart,
  Bot,
  Settings,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { Logo } from '@/components/shared/Logo';

const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Invoices', href: '/invoices', icon: FileText },
  { label: 'Inventory', href: '/inventory', icon: Package },
  { label: 'Approvals', href: '/approvals', icon: CheckSquare },
  { label: 'Suppliers', href: '/suppliers', icon: Truck },
  { label: 'Purchase Orders', href: '/purchase-orders', icon: ShoppingCart },
  { label: 'Agent Activity', href: '/activity', icon: Bot },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar({ open, onClose, restaurantName, role }) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col bg-[#111318] text-slate-300 border-r border-white/10">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link href="/dashboard" className="flex items-center" onClick={onClose}>
          <Logo variant="light" />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Active Tenant */}
      <div className="mx-3 mt-4 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
        <p className="text-[11px] text-slate-400">Workspace</p>
        <p className="mt-0.5 truncate text-xs font-medium text-white">
          {restaurantName || 'Loading...'}
        </p>
        {role && <p className="mt-0.5 text-[11px] font-mono text-teal-400">{role}</p>}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                'relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-medium transition-colors',
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-[#0F766E]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Quiet Footer */}
      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-500">
        Demo ledger · RLS enforced
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {content}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#111318]/60 backdrop-blur-xs"
            onClick={onClose}
          />
          <div className="fixed inset-y-0 left-0 z-10 w-60">{content}</div>
        </div>
      )}
    </>
  );
}
