# ServePilot AI — 20-Minute Walkthrough Demo Script

## Objective
Demonstrate end-to-end restaurant back-office automation, AI invoice extraction, deterministic price/quantity validation, human-in-the-loop approvals, low-stock PO drafting, and strict multi-tenant RLS isolation.

---

### Minutes 0–3: Login & Multi-Tenant Isolation Overview
1. Open `/login`.
2. Sign in as **Hyderabad Kitchen** (`hyderabad@servepilot.demo`).
3. Point out the deep navy sidebar, active restaurant badge, and role (`Owner`).
4. Navigate to `/dashboard`: highlight live KPI cards (Total Inventory Items, Invoices Processed, Pending Approvals, Low Stock Items, Monthly Expenses), Monthly Purchase Expenditure chart, and Inventory Status chart.

### Minutes 3–8: Invoice Management & AI Upload Pipeline
1. Open `/invoices` and demonstrate search by invoice number, supplier filter, and status filter.
2. Open `/invoices/DF-2026-1042` (seeded demo invoice) to show the side-by-side **Document Preview** and **Extraction Result**:
   - **Fresh Tomato**: +20.0% price increase flagged (`₹25` -> `₹30`).
   - **Onions Red Grade A**: Matched via supplier alias, -14.3% price decrease flagged.
   - **Truffle Infused Herb Mix**: Flagged as `unknown_product` (AI does not invent inventory items).
   - **Cooking Oil 15L Tin**: Flagged for `unit_mismatch` / `pack_size_mismatch`.
3. Navigate to `/invoices/new`, drag-and-drop a sample PDF or PNG invoice, select a supplier, and click **Upload & Start AI Processing** to show real-time progress states and structured extraction.

### Minutes 8–12: Approval Workflow & Verified Goods Receipt
1. Navigate to `/approvals`.
2. Show the flagged items waiting for manager review.
3. For **Fresh Tomato**, adjust **Actual Received Quantity** from `20` to `18` (demonstrating partial delivery verification), keep **Verify goods receipt & record stock movement** checked, and click **Approve**.
4. For **Truffle Infused Herb Mix**, click **Reject** with a review comment, demonstrating that rejected items preserve existing inventory values.
5. Re-submit or refresh to highlight duplicate-approval protection (no duplicate stock movements).

### Minutes 12–15: Inventory, Stock History & Suppliers
1. Navigate to `/inventory`: show low-stock warning badges on **Tomatoes**, **Chicken Breast**, and **All-Purpose Flour**.
2. Click the **History** icon on **Tomatoes** to show the newly recorded `receipt` stock movement (`+18 kg`) and updated purchase price history.
3. Navigate to `/suppliers`: inspect dummy GSTINs, supplied products, and purchase history.

### Minutes 15–18: Low-Stock Agent & Purchase Order Drafts
1. Navigate to `/purchase-orders`.
2. Click **Run Low-Stock Agent**.
3. Show the newly generated `draft` Purchase Order calculated using `Required = Target Stock - Available Stock`, grouped by preferred supplier.
4. Edit a line quantity, save, and approve the internal PO draft (noting no external supplier messages are sent).

### Minutes 18–20: Agent Activity, Cost Tracking & Tenant Isolation Proof
1. Navigate to `/activity`: inspect the chronological timeline of `extract_invoice()`, `find_supplier()`, `match_and_validate()`, `manager_approved()`, and `create_purchase_order_draft()` with token usage and estimated AI cost.
2. Sign out and sign in as **Mumbai Kitchen** (`mumbai@servepilot.demo`): verify that **Hyderabad Kitchen's** invoices, inventory, approvals, and POs are completely invisible.
