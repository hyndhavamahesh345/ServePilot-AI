'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileSearch,
  GitMerge,
  TrendingUp,
  AlertTriangle,
  ShoppingCart,
  UserCheck,
  PackageCheck,
  ChevronRight,
} from 'lucide-react';

const WORKFLOW_STEPS = [
  {
    id: 'upload',
    step: '01',
    title: 'Upload a supplier invoice',
    summary: 'Drop a PDF or photo into private, tenant-scoped storage.',
    icon: Upload,
    badge: 'Private Storage',
    details: [
      { label: 'File', value: 'demo-df-1042.pdf (142.8 KB)' },
      { label: 'Storage path', value: 'hyderabad-kitchen/df-1042.pdf' },
      { label: 'Duplicate check', value: 'Unique per supplier + invoice #' },
    ],
  },
  {
    id: 'extract',
    step: '02',
    title: 'AI extracts invoice items',
    summary: 'Multimodal vision + PDF.js produces Zod-validated JSON with null for unreadable fields.',
    icon: FileSearch,
    badge: 'Zod Validated',
    details: [
      { label: 'Supplier', value: 'Deccan Fresh Produce (Demo)' },
      { label: 'Extracted lines', value: '4 items · 96% avg confidence' },
      { label: 'Est. AI cost', value: '$0.000372 (1,120 in / 340 out)' },
    ],
  },
  {
    id: 'match',
    step: '03',
    title: 'Matches them with inventory',
    summary: 'Exact names, supplier aliases, metric conversions, and fuzzy candidate scoring.',
    icon: GitMerge,
    badge: 'Alias + Fuzzy',
    details: [
      { label: 'Fresh Tomato', value: 'Matched → Tomatoes (96% normalized)' },
      { label: 'Onions Red Grade A', value: 'Matched → Onions (94% alias)' },
      { label: 'Truffle Herb Mix', value: 'Unmatched (12% confidence)' },
    ],
  },
  {
    id: 'price',
    step: '04',
    title: 'Detects price changes',
    summary: 'Deterministic backend arithmetic compares billed rates against last purchase price.',
    icon: TrendingUp,
    badge: 'Threshold 10%',
    details: [
      { label: 'Tomatoes', value: '₹25.00 → ₹30.00/kg (+20.0% spike)' },
      { label: 'Onions', value: '₹28.00 → ₹24.00/kg (-14.3% drop)' },
      { label: 'Basmati Rice', value: '₹92.00 → ₹92.00/kg (0.0%)' },
    ],
  },
  {
    id: 'discrepancy',
    step: '05',
    title: 'Flags discrepancies',
    summary: 'Routes price spikes, unknown SKUs, and pack-size mismatches to the review queue.',
    icon: AlertTriangle,
    badge: '4 Flagged',
    details: [
      { label: 'Price increase', value: 'Tomatoes exceeded 10% threshold' },
      { label: 'Unknown product', value: 'Truffle Herb Mix not in catalog' },
      { label: 'Unit mismatch', value: 'Cooking Oil 15L Tin (tin vs ltr)' },
    ],
  },
  {
    id: 'po',
    step: '06',
    title: 'Drafts purchase orders',
    summary: 'Low-stock scan computes Target minus Available stock and groups drafts by supplier.',
    icon: ShoppingCart,
    badge: 'Internal Draft',
    details: [
      { label: 'PO Number', value: 'PO-HYD-2026-001' },
      { label: 'Replenishment', value: 'Tomatoes (32 kg) + Chicken Breast (24 kg)' },
      { label: 'Estimated total', value: '₹6,560.00 (awaiting approval)' },
    ],
  },
  {
    id: 'approval',
    step: '07',
    title: 'Requests human approval',
    summary: 'Managers verify actual delivered quantities and approve or reject flagged changes.',
    icon: UserCheck,
    badge: 'Human-in-the-Loop',
    details: [
      { label: 'Billed vs Received', value: 'Tomatoes: 20 kg billed → 18 kg received' },
      { label: 'Unknown item', value: 'Rejected by manager (catalog preserved)' },
      { label: 'Audit log', value: 'Actor, timestamp & comment recorded' },
    ],
  },
  {
    id: 'inventory',
    step: '08',
    title: 'Updates inventory after approval',
    summary: 'Atomic PostgreSQL RPC records idempotent stock movements only after receipt verification.',
    icon: PackageCheck,
    badge: 'Atomic RPC',
    details: [
      { label: 'Stock movement', value: '+18.0 kg Tomatoes (receipt)' },
      { label: 'Idempotency key', value: 'approval:<uuid> (duplicate-safe)' },
      { label: 'New stock level', value: '8.0 kg → 26.0 kg available' },
    ],
  },
];

export function InteractiveWorkflowDemo() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = WORKFLOW_STEPS[activeIndex];
  const CurrentIcon = current.icon;

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      {/* Step Selector List */}
      <div className="lg:col-span-5 space-y-1.5">
        {WORKFLOW_STEPS.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-left transition-colors cursor-pointer border ${
                isActive
                  ? 'border-[#111318]/15 bg-white shadow-xs text-[#111318]'
                  : 'border-transparent bg-transparent text-[#575b66] hover:bg-white/60 hover:text-[#111318]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-[#0F766E] font-semibold' : 'text-[#787c87]'
                  }`}
                >
                  {item.step}
                </span>
                <span className="truncate text-sm font-medium">{item.title}</span>
              </div>
              <ChevronRight
                className={`h-4 w-4 shrink-0 transition-transform ${
                  isActive ? 'text-[#0F766E] translate-x-0.5' : 'text-[#787c87]/60'
                }`}
                strokeWidth={1.5}
              />
            </button>
          );
        })}
      </div>

      {/* Live Step Preview Panel */}
      <div className="lg:col-span-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-[#111318]/10 bg-white p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#111318]/10 bg-[#FAF9F6] text-[#0F766E]">
                  <CurrentIcon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-mono text-xs text-[#787c87]">Step {current.step} of 08</p>
                  <h3 className="text-lg font-semibold text-[#111318]">{current.title}</h3>
                </div>
              </div>
              <span className="rounded-md border border-[#0F766E]/20 bg-[#0F766E]/10 px-2.5 py-1 text-xs font-medium text-[#0F766E] shrink-0">
                {current.badge}
              </span>
            </div>

            <p className="text-sm text-[#575b66] leading-relaxed">{current.summary}</p>

            <div className="divide-y divide-[#111318]/8 rounded-xl border border-[#111318]/8 bg-[#FAF9F6] px-4">
              {current.details.map((d) => (
                <div
                  key={d.label}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-3 text-xs"
                >
                  <span className="text-[#787c87]">{d.label}</span>
                  <span className="font-mono font-medium text-[#111318] tabular-nums">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + WORKFLOW_STEPS.length) % WORKFLOW_STEPS.length)
                }
                className="text-xs font-medium text-[#575b66] hover:text-[#111318] cursor-pointer"
              >
                Previous step
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % WORKFLOW_STEPS.length)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1f2430] transition-colors cursor-pointer"
              >
                Next step
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
