'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';

const RECENT_LINES = [
  {
    invoice: 'DF-2026-1042',
    supplier: 'Deccan Fresh Produce',
    item: 'Fresh Tomato · 20 kg',
    amount: '₹600.00',
    variance: '+20.0%',
    status: 'Approval required',
    alert: true,
  },
  {
    invoice: 'DF-2026-1042',
    supplier: 'Deccan Fresh Produce',
    item: 'Onions Red Grade A · 30 kg',
    amount: '₹720.00',
    variance: '-14.3%',
    status: 'Price drop flagged',
    alert: true,
  },
  {
    invoice: 'TS-2026-0881',
    supplier: 'Telangana Staples & Dairy',
    item: 'Basmati Rice · 50 kg',
    amount: '₹4,600.00',
    variance: '0.0%',
    status: 'Receipt verified',
    alert: false,
  },
];

export function HeroDashboardMockup() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-[#111318]/12 bg-white shadow-[0_24px_64px_-20px_rgba(17,19,24,0.12)] overflow-hidden"
    >
      {/* Clean App Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111318]/8 bg-[#FAF9F6] px-6 py-3.5">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-[#111318]">Hyderabad Kitchen</span>
          <span className="text-[#787c87]">·</span>
          <span className="text-[#575b66]">Back-office ledger</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#575b66]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#0F766E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
            RLS isolated
          </span>
          <span className="font-mono tabular-nums text-[#787c87]">Dec 2026</span>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#111318]/8 border-b border-[#111318]/8">
        <div className="p-5">
          <p className="text-xs text-[#787c87]">Tracked ingredients</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            8 SKUs
          </p>
          <p className="mt-1 text-[11px] text-[#0F766E]">3 flagged below min</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#787c87]">Pending approvals</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-amber-700">
            4 items
          </p>
          <p className="mt-1 text-[11px] text-[#575b66]">Awaiting receipt check</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#787c87]">Monthly spend</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            ₹18,973.50
          </p>
          <p className="mt-1 text-[11px] text-[#575b66]">Verified + pending</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#787c87]">Draft PO value</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            ₹6,560.00
          </p>
          <p className="mt-1 text-[11px] text-[#575b66]">PO-HYD-2026-001</p>
        </div>
      </div>

      {/* Live Reconciliation Table */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-[#111318]">
            Recent invoice line reconciliation
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
            Live workflow <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#111318]/8 text-[#787c87]">
                <th className="py-2 pr-4 font-medium">Invoice</th>
                <th className="py-2 pr-4 font-medium">Line item</th>
                <th className="py-2 pr-4 font-medium text-right">Line total</th>
                <th className="py-2 pr-4 font-medium text-right">Price delta</th>
                <th className="py-2 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111318]/6">
              {RECENT_LINES.map((row, i) => (
                <tr key={i} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-mono font-medium text-[#111318]">{row.invoice}</p>
                    <p className="text-[11px] text-[#787c87]">{row.supplier}</p>
                  </td>
                  <td className="py-3 pr-4 font-medium text-[#111318]">{row.item}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-[#111318] text-right">
                    {row.amount}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-right text-[#575b66]">
                    {row.variance}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        row.alert ? 'text-amber-700' : 'text-[#0F766E]'
                      }`}
                    >
                      {row.alert ? (
                        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.5} />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      )}
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
