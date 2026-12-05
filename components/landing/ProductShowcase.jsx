'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatCurrency } from '@/lib/utils/format';

const TABS = [
  {
    id: 'invoices',
    label: 'Invoice extraction',
    ref: 'DF-2026-1042',
    supplier: 'Deccan Fresh Produce',
    meta: '4 line items · ₹5,901.00 total',
    rows: [
      { item: 'Fresh Tomato', qty: '20 kg', price: 30, delta: '+20.0%', state: 'Flagged' },
      { item: 'Onions Red Grade A', qty: '30 kg', price: 24, delta: '-14.3%', state: 'Flagged' },
      { item: 'Truffle Herb Mix', qty: '2 pack', price: 1450, delta: 'Unmatched', state: 'Review' },
      { item: 'Cooking Oil 15L Tin', qty: '10 tin', price: 140, delta: 'Unit mismatch', state: 'Review' },
    ],
  },
  {
    id: 'approvals',
    label: 'Approvals & receipt',
    ref: 'Queue · 2 items',
    supplier: 'Hyderabad Kitchen',
    meta: 'Stock updates only after verified receipt',
    rows: [
      { item: 'Tomatoes (DF-2026-1042)', qty: '18 / 20 kg recvd', price: 30, delta: '+20.0%', state: 'Pending' },
      { item: 'Basmati Rice (TS-2026-0881)', qty: '50 / 50 kg recvd', price: 92, delta: '0.0%', state: 'Verified' },
    ],
  },
  {
    id: 'inventory',
    label: 'Ingredient ledger',
    ref: '8 tracked SKUs',
    supplier: 'Hyderabad Kitchen',
    meta: 'Updated from verified receipts',
    rows: [
      { item: 'Basmati Rice', qty: '45.0 kg', price: 92, delta: 'Min 20 kg', state: 'Healthy' },
      { item: 'Tomatoes', qty: '8.0 kg', price: 25, delta: 'Min 15 kg', state: 'Low stock' },
      { item: 'Chicken Breast', qty: '6.0 kg', price: 240, delta: 'Min 12 kg', state: 'Low stock' },
      { item: 'All-Purpose Flour', qty: '12.0 kg', price: 42, delta: 'Min 15 kg', state: 'Low stock' },
    ],
  },
  {
    id: 'po',
    label: 'PO drafts',
    ref: 'PO-HYD-2026-001',
    supplier: 'Deccan Fresh Produce',
    meta: 'Target minus available stock · Internal draft',
    rows: [
      { item: 'Tomatoes', qty: '32 kg', price: 25, delta: '₹800.00', state: 'Draft' },
      { item: 'Chicken Breast', qty: '24 kg', price: 240, delta: '₹5,760.00', state: 'Draft' },
    ],
  },
];

export function ProductShowcase() {
  const [activeId, setActiveId] = useState('invoices');
  const activeTab = TABS.find((t) => t.id === activeId) || TABS[0];

  return (
    <div className="rounded-2xl border border-white/12 bg-[#0b1120]/85 backdrop-blur-xl shadow-[0_24px_80px_-20px_rgba(37,99,235,0.25),inset_0_1px_0_0_rgba(255,255,255,0.08)] overflow-hidden">
      {/* Glassmorphic Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          <span className="font-medium text-white">{activeTab.supplier}</span>
          <span className="font-mono tabular-nums text-slate-400">{activeTab.ref}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#050811]/60 p-1 border border-white/8">
          {TABS.map((tab) => {
            const isActive = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveId(tab.id)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="showcase-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-[#2563eb] shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger Body */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between pb-3 border-b border-white/8">
          <p className="text-xs text-slate-400">{activeTab.meta}</p>
          <span className="font-mono text-[11px] text-slate-500">INR · Demo ledger</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="mt-3 overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Item</th>
                  <th className="py-2 pr-4 font-medium">Quantity</th>
                  <th className="py-2 pr-4 font-medium text-right">Unit price</th>
                  <th className="py-2 pr-4 font-medium text-right">Variance</th>
                  <th className="py-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {activeTab.rows.map((row, idx) => {
                  const isAttention =
                    row.state === 'Flagged' ||
                    row.state === 'Review' ||
                    row.state === 'Pending' ||
                    row.state === 'Low stock';

                  return (
                    <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 pr-4 font-medium text-white">{row.item}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                        {row.qty}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-white text-right">
                        {formatCurrency(row.price, 'INR')}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-300 text-right">
                        {row.delta}
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isAttention ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAttention ? 'bg-amber-400' : 'bg-emerald-400'
                            }`}
                          />
                          {row.state}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
