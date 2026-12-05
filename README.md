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

- **Public Editorial Landing Page (`/`)**: Asymmetric split hero with an interactive 4-tab ledger preview (`Invoice extraction`, `Approvals & receipt`, `Ingredient ledger`, `PO drafts`).
- **Multi-Tenant Isolation**: All 16 tables enforce PostgreSQL Row-Level Security (`is_restaurant_member`, `has_restaurant_role`) alongside private Storage RLS scoped to `<restaurant_id>/<file>`.
- **AI Invoice Extraction (`/invoices/new`, `/invoices/[id]`)**: Supports PDF (via PDF.js text and canvas rendering) and JPG/PNG images with Zod-validated structured JSON output, confidence scores, nullable unknown fields, and configurable token cost estimation.
- **Inventory Matching & Price Guardrails**: Deterministic price comparison, configurable price-spike thresholds, supplier alias matching, metric unit conversions, unknown-product flagging, and duplicate invoice prevention.
- **Human-in-the-Loop Approvals & Verified Goods Receipts (`/approvals`)**: Unapproved or unverified invoices never alter stock. Approvals execute atomically via PostgreSQL RPCs (`approve_invoice_line_atomic`, `reject_invoice_line_atomic`) with idempotency keys.
- **Low-Stock Agent & PO Drafts (`/purchase-orders`)**: Computes `Target Stock - Available Stock` and generates internal purchase order drafts grouped by preferred supplier.
- **Traceable Agent Activity (`/activity`)**: Chronological audit trail of AI calls and backend tool executions with token usage, duration, and estimated AI cost.

## Application Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Public landing page & interactive workspace preview |
| `/login` | Supabase Auth sign-in, password reset, and demo tenant quick-fill |
| `/dashboard` | Live KPIs, monthly expenditure chart, inventory status, recent activity |
| `/invoices` | Searchable, filterable invoice list |
| `/invoices/new` | Drag-and-drop invoice upload with PDF.js preview & AI extraction |
| `/invoices/[id]` | Side-by-side document preview, extracted lines, and goods-receipt verification |
| `/inventory` | TanStack Table ingredient ledger, add/edit modal, stock & price history |
| `/approvals` | Flagged line-item review queue with atomic approve/reject & receipt check |
| `/suppliers` | Dummy supplier directory, GSTINs, supplied products, and purchase history |
| `/purchase-orders` | Low-stock agent runner and internal PO draft review/approval |
| `/activity` | Chronological AI agent and tool execution timeline |
| `/settings` | Restaurant profile, price-change threshold, and team membership roles |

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

For fastest tab navigation (pre-compiled production server):

```bash
npm run build
npm run start
```

Open `http://localhost:3000/` or `http://localhost:3000/login` and sign in with either demo account:
- **Hyderabad Kitchen**: `hyderabad@servepilot.demo` / `DemoUser#2026!`
- **Mumbai Kitchen**: `mumbai@servepilot.demo` / `DemoUser#2026!`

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
