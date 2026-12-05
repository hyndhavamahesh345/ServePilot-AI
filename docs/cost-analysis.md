# ServePilot AI — AI Processing Cost Analysis

> **Scope Disclaimer**: All figures below represent **AI model token processing cost estimates only**, calculated from actual recorded `input_tokens` and `output_tokens` using configurable environment rates. Storage, database, and hosting costs are excluded.

## Configurable Pricing Model

ServePilot AI reads model selection and pricing from server-side environment variables:

```env
OPENAI_MODEL=gpt-4o-mini
OPENAI_INPUT_PRICE_PER_1M=0.15
OPENAI_OUTPUT_PRICE_PER_1M=0.60
```

Formula (`lib/ai/cost.js`):

$$\text{Estimated Cost (USD)} = \frac{\text{Input Tokens}}{1{,}000{,}000} \times P_{\text{in}} + \frac{\text{Output Tokens}}{1{,}000{,}000} \times P_{\text{out}}$$

## Per-Invoice Cost Breakdown (Typical 1-Page Invoice)

| Metric | Text-Based PDF | Scanned Image / Photo |
| :--- | :--- | :--- |
| Input Tokens | ~950 – 1,200 | ~1,400 – 2,200 |
| Output Tokens | ~280 – 380 | ~280 – 380 |
| Estimated AI Cost (`gpt-4o-mini`) | **~$0.00035 USD** | **~$0.00050 USD** |

## Monthly Projection (Per Restaurant)

| Monthly Volume | Estimated AI Processing Cost |
| :--- | :--- |
| 100 invoices / month | ~$0.04 – $0.05 USD |
| 500 invoices / month | ~$0.18 – $0.25 USD |
| 2,000 invoices / month | ~$0.70 – $1.00 USD |

## Cost Optimization Controls

1. **Client-Side PDF.js Text Extraction**: When a PDF contains selectable text, ServePilot AI sends extracted text rather than high-resolution page images, reducing vision token overhead.
2. **Deterministic Backend Math**: Price comparisons, discrepancy checks, and PO calculations run in JavaScript rather than LLM calls—zero token cost and 100% arithmetic accuracy.
3. **Duplicate Invoice Prevention**: Unique `(restaurant_id, supplier_id, invoice_number)` checks prevent re-processing duplicate uploads.
