# ServePilot AI

**ServePilot AI** is a multi-tenant restaurant back-office automation platform built with Next.js App Router (JavaScript/JSX), Tailwind CSS, Supabase (PostgreSQL, Auth, Private Storage, and Row-Level Security), and the OpenAI JavaScript SDK.

> **Demo Environment Notice**: All restaurants, suppliers, ingredients, and invoices in this application are synthetic demo records. ServePilot AI does not connect to real suppliers, banking systems, or payment processors.

## Architecture Overview

```mermaid
flowchart LR
  User["Restaurant Manager / Owner"] --> NextApp["Next.js App Router UI"]
  NextApp --> Auth["Supabase Auth (JWT Cookies)"]
  NextApp --> API["Next.js Route Handlers"]
  API -->|"RLS-Enforced Queries"| SupaDB["Supabase PostgreSQL (16 Tables)"]
  API -->|"Private Signed URLs"| Storage["Supabase Private Storage (invoices/)"]
  API -->|"Multimodal Vision + JSON"| OpenAI["OpenAI API (Configurable Model)"]
  API -->|"Deterministic Checks"| Engine["Matching & Price Validator"]
  SupaDB -->|"Atomic RPC"| Stock["Goods Receipts & Stock Movements"]
```

## Core Capabilities

- **Editorial Landing Website (`/`)**: Warm off-white (`#FAF9F6`) SaaS landing page with interactive 8-step workflow demo, AI assistant demo, and food-cost/demand analytics showcase.
- **Multi-Tenant Isolation**: All 16 tables enforce PostgreSQL Row-Level Security (`is_restaurant_member`, `has_restaurant_role`) alongside private Storage RLS scoped to `<restaurant_id>/<file>`.
- **AI Invoice Extraction (`/invoices/new`, `/invoices/[id]`)**: Supports PDF (via PDF.js text and canvas rendering) and JPG/PNG images with Zod-validated structured JSON output, confidence scores, nullable unknown fields, and configurable token cost estimation.
- **Inventory Matching & Price Guardrails**: Deterministic price comparison, configurable price-spike thresholds, supplier alias matching, metric unit conversions, unknown-product flagging, and duplicate invoice prevention.
- **Human-in-the-Loop Approvals & Verified Goods Receipts (`/approvals`)**: Unapproved or unverified invoices never alter stock. Approvals execute atomically via PostgreSQL RPCs (`approve_invoice_line_atomic`, `reject_invoice_line_atomic`) with idempotency keys.
- **Low-Stock Agent & PO Drafts (`/purchase-orders`)**: Computes `Target Stock - Available Stock` and generates internal purchase order drafts grouped by preferred supplier.
- **Traceable Agent Activity (`/activity`)**: Chronological audit trail of AI calls and backend tool executions with token usage, duration, and estimated AI cost.
- **Instant Tab Navigation**: In-memory Stale-While-Revalidate cache (`lib/utils/clientCache.js`) with background tab prefetching across all 8 workspace tabs.

## Project Structure

```text
app/
  page.jsx                     # Public editorial landing page
  login/page.jsx               # Supabase Auth sign-in & demo tenant quick-fill
  auth/callback/route.js       # Auth code exchange callback
  (app)/                       # Authenticated workspace routes (AppShell)
    dashboard/page.jsx         # KPIs, 4-step workflow guide, expenditure chart
    invoices/                  # List, upload (/new), and detail (/[id])
    inventory/page.jsx         # Ingredient ledger, add/edit, stock & price history
    approvals/page.jsx         # Flagged line-item approval & receipt queue
    suppliers/page.jsx         # Dummy supplier directory & purchase history
    purchase-orders/page.jsx   # Low-stock agent runner & internal PO drafts
    activity/page.jsx          # Traceable AI agent & tool execution timeline
    settings/page.jsx          # Restaurant profile, thresholds & team roles
  api/                         # Server-only Route Handlers (RLS-enforced)
components/
  ui/                          # Base primitives (Button, Card, Badge, Input, Dialog)
  layout/                      # AppShell, Sidebar, Topbar
  landing/                     # HeroDashboardMockup, InteractiveWorkflowDemo, AiAssistantDemo, AnalyticsShowcase
  dashboard/                   # DashboardCard
  invoices/                    # InvoiceUpload, InvoicePreview, ExtractionResult
  inventory/                   # InventoryTable
  approvals/                   # ApprovalCard
  purchase-orders/             # PurchaseOrderCard
  shared/                      # Logo, MotionPrimitives, EmptyState, LoadingSkeleton, ConfirmationDialog, PriceChangeBadge, LowStockAlert, AgentActivityTimeline
hooks/
  useRestaurant.js             # Active tenant context & background tab prefetching
lib/
  supabase/                    # Browser client, SSR server client, and auth guard
  ai/                          # OpenAI invoice extractor & configurable cost calculator
  matching/                    # Exact, alias, normalized & fuzzy inventory matcher
  pricing/                     # Deterministic price & discrepancy validator
  inventory/                   # Low-stock replenishment calculator
  agent/                       # Agent run activity logger
  validations/                 # Zod schemas & file validation
  utils/                       # Formatting, class merging & client SWR cache
database/
  migrations/                  # 001_initial_schema.sql, 002_rls_policies.sql, 003_atomic_workflows.sql
  seed/                        # seed.sql (Hyderabad Kitchen & Mumbai Kitchen)
scripts/
  seed-demo.mjs                # Provisions & links demo Supabase Auth users
  test-rls.mjs                 # Verifies cross-tenant & private storage isolation
tests/                         # Node unit tests (matching, pricing, stock, validation)
docs/                          # Architecture one-pager, cost analysis, demo script, sample invoice
```

## Setup Instructions

### 1. Prerequisites

- Node.js 20+
- A Supabase project
- An OpenAI API key (required only for running AI extraction on newly uploaded invoices)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase and OpenAI credentials:

```bash
cp .env.example .env.local
```

### 4. Run Supabase Migrations & Seed Data

In **Supabase Dashboard → SQL Editor**, run these 4 files in order:

1. `database/migrations/001_initial_schema.sql`
2. `database/migrations/002_rls_policies.sql`
3. `database/migrations/003_atomic_workflows.sql`
4. `database/seed/seed.sql`

Then provision and link the two isolated demo accounts (**Hyderabad Kitchen** and **Mumbai Kitchen**):

```bash
node scripts/seed-demo.mjs
```

### 5. Run the Application

For development (with Turbopack):

```bash
npm run dev
```

For production (pre-compiled routes):

```bash
npm run build
npm run start
```

Open `http://localhost:3000/` or `http://localhost:3000/login` and sign in with either demo account:
- **Hyderabad Kitchen**: `hyderabad@servepilot.demo` / `DemoUser#2026!`
- **Mumbai Kitchen**: `mumbai@servepilot.demo` / `DemoUser#2026!`

To test AI invoice upload & extraction, drag and drop [docs/sample-invoice-df-2099.jpg](docs/sample-invoice-df-2099.jpg) on `/invoices/new`.

## Testing & Verification

- **Unit Tests** (`npm test` — 13/13 passing across `tests/*.test.mjs`):
  - `tests/pricing.test.mjs` — price comparisons, discrepancy flags, and invoice total checks
  - `tests/matching.test.mjs` — exact, alias, normalized matching, and unit conversions
  - `tests/stockCalculator.test.mjs` — `Target - Available` replenishment and supplier grouping
  - `tests/validations.test.mjs` — file validation, Zod extraction schema, and AI cost calculation
- **Linting**: `npm run lint`
- **Multi-Tenant RLS & Private Storage Test**:

```bash
node scripts/test-rls.mjs
```

## Documentation

- [Architecture One-Pager](docs/architecture-one-pager.md)
- [20-Minute Demo Script](docs/demo-script.md)
- [AI Processing Cost Analysis](docs/cost-analysis.md)
