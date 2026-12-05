import test from 'node:test';
import assert from 'node:assert/strict';
import {
  comparePrices,
  detectLineDiscrepancies,
  validateInvoiceTotals,
} from '../lib/pricing/validator.js';

test('comparePrices detects price increase exceeding threshold', () => {
  const res = comparePrices(25, 30, 10);
  assert.equal(res.priceChangePct, 20);
  assert.equal(res.isIncrease, true);
  assert.equal(res.isDecrease, false);
  assert.equal(res.exceedsThreshold, true);
});

test('comparePrices detects price decrease', () => {
  const res = comparePrices(28, 24, 10);
  assert.equal(res.priceChangePct, -14.29);
  assert.equal(res.isDecrease, true);
  assert.equal(res.exceedsThreshold, true);
});

test('comparePrices handles null/zero previous price safely', () => {
  const res = comparePrices(null, 50, 10);
  assert.equal(res.priceChangePct, null);
  assert.equal(res.exceedsThreshold, false);
});

test('detectLineDiscrepancies flags unknown product, missing quantity, and pack-size mismatch', () => {
  const res = detectLineDiscrepancies({
    line: {
      description: 'Cooking Oil 15L Tin',
      quantity: 0,
      unit: 'tin',
      unit_price: 2100,
      line_total: 0,
    },
    matchResult: { matchedItem: null, confidence: 0.1, method: 'none', unitMismatch: false },
    thresholdPct: 10,
  });

  assert.equal(res.needsReview, true);
  assert.ok(res.flags.includes('missing_quantity'));
  assert.ok(res.flags.includes('unknown_product'));
  assert.ok(res.flags.includes('pack_size_mismatch'));
});

test('detectLineDiscrepancies flags line total inconsistency', () => {
  const res = detectLineDiscrepancies({
    line: {
      description: 'Tomatoes',
      quantity: 20,
      unit: 'kg',
      unit_price: 25,
      line_total: 650, // expected 500
    },
    matchResult: {
      matchedItem: { id: '1', name: 'Tomatoes', unit: 'kg', last_purchase_price: 25 },
      confidence: 0.99,
      method: 'exact',
      unitMismatch: false,
      needsReview: false,
    },
    thresholdPct: 10,
  });

  assert.ok(res.flags.includes('total_inconsistency'));
  assert.equal(res.needsReview, true);
});

test('validateInvoiceTotals detects header vs line sum mismatch', () => {
  const check = validateInvoiceTotals({
    subtotal: 1000,
    line_items: [{ line_total: 400 }, { line_total: 400 }],
  });
  assert.equal(check.consistent, false);
  assert.equal(check.lineSum, 800);
});
