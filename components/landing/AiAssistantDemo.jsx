'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, ArrowUpRight } from 'lucide-react';

const PROMPTS = [
  {
    id: 'price-spikes',
    question: 'Which ingredients had price increases over 10% this month?',
    answer:
      'One ingredient exceeded your 10% price-change threshold in Hyderabad Kitchen during December:',
    bullets: [
      'Tomatoes (Invoice DF-2026-1042, Deccan Fresh Produce): ₹25.00/kg → ₹30.00/kg (+20.0%).',
      'Flagged in the Approvals queue; stock has not been updated pending manager review.',
    ],
    meta: 'Source: invoice_lines + approvals · Verified deterministically',
  },
  {
    id: 'reorder',
    question: 'What needs to be reordered right now for Hyderabad Kitchen?',
    answer:
      'Three ingredients are currently below minimum stock thresholds. A draft PO is ready for your approval:',
    bullets: [
      'Tomatoes: 8.0 kg available (min 15 kg) → 32 kg suggested to reach 40 kg target.',
      'Chicken Breast: 6.0 kg available (min 12 kg) → 24 kg suggested to reach 30 kg target.',
      'Draft PO-HYD-2026-001 totals ₹6,560.00 (internal draft only; not sent to supplier).',
    ],
    meta: 'Source: inventory_items + purchase_orders · Target − Available',
  },
  {
    id: 'spend',
    question: 'Summarize our 6-month supplier spend trend.',
    answer:
      'Hyderabad Kitchen recorded ₹64,753.50 across 6 supplier invoices from July through December 2026:',
    bullets: [
      'Peak spend occurred in September (₹14,910.00) and November (₹13,072.50).',
      'Deccan Fresh Produce and Telangana Staples account for 100% of tracked demo spend.',
    ],
    meta: 'Source: invoices (RLS-scoped to Hyderabad Kitchen)',
  },
];

export function AiAssistantDemo() {
  const [selectedId, setSelectedId] = useState(PROMPTS[0].id);
  const active = PROMPTS.find((p) => p.id === selectedId) || PROMPTS[0];

  return (
    <div className="rounded-2xl border border-[#111318]/10 bg-white overflow-hidden shadow-sm">
      <div className="grid lg:grid-cols-12">
        {/* Prompt Selector */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#111318]/8 bg-[#FAF9F6] p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
            <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
            Ask ServePilot Assistant
          </div>
          <p className="text-sm text-[#575b66]">
            Select a question to inspect how the assistant grounds answers in your restaurant&apos;s
            verified invoices, inventory, and purchase orders.
          </p>
          <div className="space-y-2 pt-1">
            {PROMPTS.map((p) => {
              const isSelected = p.id === selectedId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#111318] bg-[#111318] text-white'
                      : 'border-[#111318]/10 bg-white text-[#111318] hover:border-[#111318]/25'
                  }`}
                >
                  {p.question}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grounded Response View */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="rounded-xl border border-[#111318]/8 bg-[#FAF9F6] px-4 py-3 text-xs font-medium text-[#111318]">
                &ldquo;{active.question}&rdquo;
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium text-[#111318]">{active.answer}</p>
                <ul className="space-y-2.5 text-sm text-[#575b66]">
                  {active.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 border-t border-[#111318]/6 pt-2.5"
                    >
                      <ArrowUpRight
                        className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5"
                        strokeWidth={1.5}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 border-t border-[#111318]/8 pt-4 flex items-center justify-between text-[11px] text-[#787c87]">
            <span className="font-mono">{active.meta}</span>
            <span>Read-only · Never bypasses approvals</span>
          </div>
        </div>
      </div>
    </div>
  );
}
