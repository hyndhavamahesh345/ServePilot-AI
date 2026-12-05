# ServePilot AI — Architecture One-Pager

## 1. Technology Choices

- **Frontend**: Next.js App Router (JavaScript/JSX), Tailwind CSS, shadcn/ui-style primitives, Lucide icons, Recharts, TanStack Table, React Dropzone, and PDF.js.
- **Backend & Security**: Next.js Route Handlers, Supabase PostgreSQL with 16 normalized tables, Supabase Auth, Private Supabase Storage, and PostgreSQL Row-Level Security (RLS).
- **AI & Validation**: OpenAI JavaScript SDK (`response_format: { type: 'json_object' }`), Zod schema validation, and deterministic JavaScript calculation engines for monetary math and stock requirements.

## 2. Application Architecture

ServePilot AI separates **AI understanding** from **deterministic financial & inventory execution**:

1. **Tenant Context Resolution (`lib/supabase/auth.js`)**: Every API route resolves the authenticated user via Supabase Auth cookies and verifies membership in `restaurant_members` before querying any table.
2. **Controlled Tool-Based Agent**: The AI model only performs document extraction (`extract_invoice()`). Supplier matching (`find_supplier()`), inventory matching (`match_inventory_item()`), price comparisons (`compare_prices()`), discrepancy detection (`detect_discrepancies()`), and stock requirement math (`calculate_stock_requirements()`) run deterministically in backend JavaScript.
3. **Atomic Stock Integrity (`003_atomic_workflows.sql`)**: Invoice uploads never increase inventory. Stock movements are created only inside `approve_invoice_line_atomic` or `/api/invoices/[id]/receive` after manager verification, protected by unique `idempotency_key` constraints.

## 3. AI Model Selection

- Model selection is configurable via `OPENAI_MODEL` (defaulting to `gpt-4o-mini` for fast, low-cost multimodal extraction of invoice images and PDFs; upgradable to `gpt-4o` for heavily degraded scans).
- Strict system instructions forbid hallucinating unreadable fields (returning `null` instead) and require per-line confidence scores.

## 4. Invoice-Processing Workflow

1. **Upload**: User drops a PDF/JPG/PNG (`<= 10 MB`). File is stored in private Supabase Storage at `<restaurant_id>/<uuid>-<filename>`.
2. **Pre-processing**: PDF.js extracts text client-side (or renders page 1 to PNG if scanned).
3. **Extraction**: Server calls OpenAI multimodal API and validates output against `InvoiceExtractionSchema` (Zod).
4. **Matching & Discrepancy Detection**: Lines are matched via exact name, supplier alias, normalized name, and fuzzy token similarity. Deterministic checks flag price spikes, price drops, unknown products, unit/pack-size mismatches, and total inconsistencies.
5. **Approval & Goods Receipt**: Flagged items enter `/approvals`. Managers verify received quantities and approve/reject atomically.

## 5. Approximate Cost per Invoice

Using `gpt-4o-mini` at configured rates (`$0.15 / 1M` input tokens, `$0.60 / 1M` output tokens):
- Typical 1-page invoice (~1,100 input tokens, ~320 output tokens): **~$0.00036 USD per invoice** (AI token processing cost only, excluding storage, database, and hosting).

## 6. Scalability Limitations

- **Synchronous Processing**: Currently `/api/invoices/[id]/process` runs synchronously within a single HTTP request; high-volume batch uploads (>20 concurrent invoices) should be moved to a background queue (e.g., Supabase Edge Functions / job worker).
- **PDF Multi-Page Vision**: Client-side PDF.js currently extracts up to 5 pages of text and renders page 1 for scanned PDFs; multi-page scanned PDFs would benefit from server-side multi-page rasterization.
- **Fuzzy Matching at Scale**: In-memory token similarity works well for <2,000 ingredients per restaurant; larger catalogs should use PostgreSQL `pg_trgm` or vector embeddings.
