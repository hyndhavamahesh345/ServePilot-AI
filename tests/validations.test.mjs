import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateInvoiceFile,
  InvoiceExtractionSchema,
} from '../lib/validations/invoice.js';
import { calculateEstimatedAiCostUsd } from '../lib/ai/cost.js';

test('validateInvoiceFile accepts PDF/JPG/PNG under 10MB and rejects invalid types/sizes', () => {
  assert.equal(validateInvoiceFile({ type: 'application/pdf', size: 1024 }).valid, true);
  assert.equal(validateInvoiceFile({ type: 'image/jpeg', size: 1024 }).valid, true);
  assert.equal(validateInvoiceFile({ type: 'image/png', size: 1024 }).valid, true);
  assert.equal(validateInvoiceFile({ type: 'text/plain', size: 1024 }).valid, false);
  assert.equal(validateInvoiceFile({ type: 'application/pdf', size: 15 * 1024 * 1024 }).valid, false);
});

test('InvoiceExtractionSchema validates structured JSON with nullable unknown fields', () => {
  const sample = {
    supplier_name: 'ABC Food Suppliers',
    invoice_number: 'INV-1024',
    invoice_date: '2026-12-04',
    currency: 'INR',
    subtotal: 8500,
    tax_total: null,
    grand_total: 8500,
    line_items: [
      {
        description: 'Fresh Tomato',
        quantity: 20,
        unit: 'kg',
        unit_price: 30,
        tax_rate: null,
        line_total: 600,
        confidence: 0.98,
      },
    ],
  };

  const parsed = InvoiceExtractionSchema.safeParse(sample);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.tax_total, null);
  assert.equal(parsed.data.line_items[0].description, 'Fresh Tomato');
});

test('calculateEstimatedAiCostUsd computes cost from configured rates', () => {
  const cost = calculateEstimatedAiCostUsd(1000, 500, {
    model: 'gpt-4o-mini',
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
  });
  // (1000/1e6)*0.15 + (500/1e6)*0.60 = 0.00015 + 0.0003 = 0.00045
  assert.equal(cost, 0.00045);
});
