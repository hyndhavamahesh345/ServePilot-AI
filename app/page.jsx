import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Logo } from '@/components/shared/Logo';
import { FadeUp, ScrollReveal } from '@/components/shared/MotionPrimitives';
import { HeroDashboardMockup } from '@/components/landing/HeroDashboardMockup';
import { InteractiveWorkflowDemo } from '@/components/landing/InteractiveWorkflowDemo';
import { AiAssistantDemo } from '@/components/landing/AiAssistantDemo';
import { AnalyticsShowcase } from '@/components/landing/AnalyticsShowcase';

const PROBLEMS = [
  {
    index: '01',
    title: 'Manual inventory management',
    description:
      'Clipboards and late-night spreadsheets consume manager hours and still drift from real kitchen stock.',
  },
  {
    index: '02',
    title: 'Supplier price fluctuations',
    description:
      'Quiet unit-price increases slip past busy kitchens and only show up weeks later in month-end P&L.',
  },
  {
    index: '03',
    title: 'Food waste',
    description:
      'Over-ordering perishables without clear par levels or delivery checks turns fresh margin into spoilage.',
  },
  {
    index: '04',
    title: 'Stock shortages',
    description:
      'Missing key ingredients mid-service forces emergency retail runs at higher prices or 86ed menu items.',
  },
  {
    index: '05',
    title: 'Labour inefficiencies',
    description:
      'Chefs and GMs spend service prep time keying invoice line items instead of leading the floor and pass.',
  },
  {
    index: '06',
    title: 'Disconnected systems',
    description:
      'Invoices, stock ledgers, and purchase orders live in separate tools that never reconcile automatically.',
  },
];

const SOLUTIONS = [
  {
    index: '01',
    title: 'AI Inventory Management',
    description:
      'Maintains a live, multi-tenant ingredient ledger updated exclusively from verified goods receipts and stock movements.',
  },
  {
    index: '02',
    title: 'Invoice Intelligence',
    description:
      'Reads PDFs and invoice photographs into Zod-validated JSON, preserving original descriptions and flagging unreadable fields.',
  },
  {
    index: '03',
    title: 'Smart Purchasing',
    description:
      'Calculates Target minus Available stock and drafts supplier-grouped purchase orders for manager review.',
  },
  {
    index: '04',
    title: 'Demand Forecasting',
    description:
      'Tracks 6-month purchase velocity and category spend to project upcoming replenishment baselines.',
  },
  {
    index: '05',
    title: 'Recipe Costing',
    description:
      'Updates ingredient unit costs deterministically on approved invoices so dish margins reflect real supplier prices.',
  },
  {
    index: '06',
    title: 'AI Restaurant Assistant',
    description:
      'Answers operational questions across invoices, stock thresholds, and draft orders with full source traceability.',
  },
];

const INTEGRATIONS = [
  {
    group: 'Point of Sale (POS)',
    description: 'Sync daily menu mix and depletion baselines to keep par levels accurate.',
    items: ['Toast', 'Square', 'Clover', 'Petpooja'],
  },
  {
    group: 'Suppliers & Distributors',
    description: 'Ingest PDF and image invoices from regional produce, dairy, and staple vendors.',
    items: ['PDF / Photo Invoices', 'Custom Product Aliases', 'GSTIN Matching', 'Internal PO Drafts'],
  },
  {
    group: 'Accounting & Finance',
    description: 'Export approved invoice headers, tax totals, and verified cost-of-goods records.',
    items: ['QuickBooks', 'Xero', 'Tally', 'CSV / JSON Ledger'],
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111318]">
      {/* Minimal Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#111318]/8 bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center">
            <Logo variant="dark" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#575b66]">
            <a href="#problem" className="hover:text-[#111318] transition-colors">
              Problem
            </a>
            <a href="#solution" className="hover:text-[#111318] transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-[#111318] transition-colors">
              Workflow
            </a>
            <a href="#analytics" className="hover:text-[#111318] transition-colors">
              Analytics
            </a>
            <a href="#integrations" className="hover:text-[#111318] transition-colors">
              Integrations
            </a>
          </nav>

          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="text-sm font-medium text-[#575b66] hover:text-[#111318] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111318] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f2430] transition-colors"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 pt-16 pb-20 sm:pt-24">
          <FadeUp className="mx-auto max-w-3xl text-center space-y-6">
            <p className="text-xs font-medium text-[#0F766E]">
              AI-powered restaurant back-office platform
            </p>
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-[#111318] sm:text-6xl leading-[1.05]">
              Your Restaurant. Running Smarter.
            </h1>
            <p className="mx-auto max-w-2xl text-base text-[#575b66] leading-relaxed sm:text-lg">
              ServePilot AI automates supplier invoice extraction, catches price fluctuations
              before they erode margins, enforces receipt-verified inventory updates, and drafts
              replenishment orders—built with strict multi-tenant isolation.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-6 py-3 text-sm font-medium text-white hover:bg-[#0d645d] transition-colors"
              >
                Get Started
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <a
                href="#solution"
                className="inline-flex items-center gap-2 rounded-lg border border-[#111318]/15 bg-white px-6 py-3 text-sm font-medium text-[#111318] hover:bg-[#f2f0ea] transition-colors"
              >
                Explore Platform
              </a>
            </div>
          </FadeUp>

          <div className="mt-14">
            <HeroDashboardMockup />
          </div>
        </div>
      </section>

      {/* 2. THE PROBLEM */}
      <section id="problem" className="bg-white border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-14 space-y-2">
            <p className="text-xs font-medium text-[#787c87]">The problem</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              Why restaurant margins leak behind the pass
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              Back-of-house teams still stitch together paper invoices, spreadsheets, and manual
              stock counts.
            </p>
          </ScrollReveal>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PROBLEMS.map((item, idx) => (
              <ScrollReveal key={item.index} delay={idx * 0.04}>
                <div className="h-full rounded-xl border border-[#111318]/10 bg-[#FAF9F6] p-6 space-y-2.5">
                  <span className="font-mono text-xs text-[#787c87]">{item.index}</span>
                  <h3 className="text-base font-semibold text-[#111318]">{item.title}</h3>
                  <p className="text-sm text-[#575b66] leading-relaxed">{item.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. THE SOLUTION */}
      <section id="solution" className="border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-14 space-y-2">
            <p className="text-xs font-medium text-[#0F766E]">The solution</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              One controlled back-office system
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              AI handles document extraction and recommendations. Deterministic code and database
              transactions govern every calculation and stock update.
            </p>
          </ScrollReveal>

          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map((item, idx) => (
              <ScrollReveal key={item.index} delay={idx * 0.04}>
                <div className="border-t border-[#111318]/12 pt-5 space-y-2">
                  <span className="font-mono text-xs text-[#0F766E]">{item.index}</span>
                  <h3 className="text-base font-semibold text-[#111318]">{item.title}</h3>
                  <p className="text-sm text-[#575b66] leading-relaxed">{item.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE PRODUCT DEMONSTRATIONS */}
      <section id="workflow" className="bg-white border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-medium text-[#0F766E]">Interactive workflow</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              From supplier invoice to verified stock in eight steps
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              Step through the real ServePilot pipeline—including human-in-the-loop approvals and
              idempotent stock updates.
            </p>
          </ScrollReveal>

          <InteractiveWorkflowDemo />
        </div>
      </section>

      {/* 5. AI ASSISTANT */}
      <section id="assistant" className="border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-medium text-[#0F766E]">AI Restaurant Assistant</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              Operational answers grounded in your ledger
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              Query supplier price spikes, low-stock replenishment needs, and monthly spend without
              digging through folders.
            </p>
          </ScrollReveal>

          <AiAssistantDemo />
        </div>
      </section>

      {/* 6. ANALYTICS */}
      <section id="analytics" className="bg-white border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-medium text-[#0F766E]">Analytics &amp; visibility</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              Food costs, stock value, and demand in one view
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              Monitor category valuation, waste, and 6-month purchase trends across every kitchen.
            </p>
          </ScrollReveal>

          <AnalyticsShowcase />
        </div>
      </section>

      {/* 7. INTEGRATIONS */}
      <section id="integrations" className="border-b border-[#111318]/8">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <ScrollReveal className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-medium text-[#0F766E]">Integrations</p>
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111318] sm:text-4xl">
              Connects your POS, suppliers, and accounting stack
            </h2>
            <p className="text-sm text-[#575b66] sm:text-base">
              Designed to bridge front-of-house sales, vendor billing, and financial reporting
              without replacing your kitchen workflow.
            </p>
          </ScrollReveal>

          <div className="grid gap-6 md:grid-cols-3">
            {INTEGRATIONS.map((col, idx) => (
              <ScrollReveal key={col.group} delay={idx * 0.05}>
                <div className="h-full rounded-xl border border-[#111318]/10 bg-white p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#111318]">{col.group}</h3>
                    <p className="mt-1 text-xs text-[#575b66] leading-relaxed">
                      {col.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-[#111318]/8 pt-4">
                    {col.items.map((name) => (
                      <span
                        key={name}
                        className="rounded-md border border-[#111318]/10 bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#111318]"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <ScrollReveal>
          <div className="rounded-2xl bg-[#111318] p-8 sm:p-14 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <p className="text-xs font-medium text-teal-400">Ready to test ServePilot AI</p>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-4xl">
                Run your restaurant back-office with verified numbers
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Sign in to the isolated demo workspace for Hyderabad Kitchen or Mumbai Kitchen and
                walk through live invoice extraction, approvals, and PO drafting.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-6 py-3 text-sm font-medium text-white hover:bg-[#0d645d] transition-colors"
              >
                Get Started
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                Open Workspace
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#111318]/8 bg-[#FAF9F6] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-[#787c87] sm:flex-row">
          <Logo variant="dark" />
          <span>Synthetic demo restaurant, supplier, and invoice data only</span>
        </div>
      </footer>
    </div>
  );
}
