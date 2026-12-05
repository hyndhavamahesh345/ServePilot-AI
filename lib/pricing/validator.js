/**
 * Deterministic Price & Quantity Validation Engine
 * Uses exact JavaScript arithmetic (never LLM calculations) to compare prices and detect discrepancies.
 */

/**
 * Compares new unit price against historical unit price.
 * @param {number|null} previousPrice
 * @param {number|null} newPrice
 * @param {number} [thresholdPct=10]
 * @returns {{
 *   previousPrice: number|null,
 *   newPrice: number|null,
 *   priceChangePct: number|null,
 *   isIncrease: boolean,
 *   isDecrease: boolean,
 *   exceedsThreshold: boolean
 * }}
 */
export function comparePrices(previousPrice, newPrice, thresholdPct = 10) {
  const prev = previousPrice !== null && previousPrice !== undefined ? Number(previousPrice) : null;
  const curr = newPrice !== null && newPrice !== undefined ? Number(newPrice) : null;

  if (prev === null || curr === null || prev <= 0 || Number.isNaN(prev) || Number.isNaN(curr)) {
    return {
      previousPrice: prev,
      newPrice: curr,
      priceChangePct: null,
      isIncrease: false,
      isDecrease: false,
      exceedsThreshold: false,
    };
  }

  const pct = Number((((curr - prev) / prev) * 100).toFixed(2));
  return {
    previousPrice: prev,
    newPrice: curr,
    priceChangePct: pct,
    isIncrease: pct > 0.01,
    isDecrease: pct < -0.01,
    exceedsThreshold: Math.abs(pct) >= Number(thresholdPct || 10),
  };
}

/**
 * Detects all discrepancies on an extracted & matched invoice line.
 * @param {object} params
 * @param {object} params.line
 * @param {object} params.matchResult
 * @param {number} [params.thresholdPct=10]
 * @returns {{
 *   flags: string[],
 *   needsReview: boolean,
 *   reasons: string[],
 *   priceComparison: object
 * }}
 */
export function detectLineDiscrepancies({ line, matchResult, thresholdPct = 10 }) {
  const flags = [];
  const reasons = [];

  if (line.quantity === null || line.quantity === undefined || Number(line.quantity) <= 0) {
    flags.push('missing_quantity');
    reasons.push('Quantity is missing or zero');
  }

  if (!matchResult?.matchedItem) {
    flags.push('unknown_product');
    reasons.push('Unknown product not found in restaurant inventory');
  } else if (matchResult.needsReview && matchResult.method === 'fuzzy') {
    flags.push('low_match_confidence');
    reasons.push(`Low match confidence (${Math.round(matchResult.confidence * 100)}%)`);
  }

  if (matchResult?.unitMismatch) {
    flags.push('unit_mismatch');
    reasons.push(
      `Unit mismatch (${line.unit || '?'} vs inventory unit ${matchResult.matchedItem?.unit || '?'})`
    );
  }

  // Pack-size mismatch heuristic (e.g. description mentions 15L/25kg while unit is tin/bag/pack)
  if (
    /\b\d+\s*(kg|l|ltr|g|ml)\b/i.test(line.description || '') &&
    ['tin', 'bag', 'pack', 'crate', 'box'].includes((line.unit || '').toLowerCase())
  ) {
    flags.push('pack_size_mismatch');
    reasons.push('Pack-size conversion requires verification');
  }

  // Deterministic line total check: quantity * unit_price vs line_total
  if (
    line.quantity !== null &&
    line.unit_price !== null &&
    line.line_total !== null
  ) {
    const expected = Number((Number(line.quantity) * Number(line.unit_price)).toFixed(2));
    const actual = Number(Number(line.line_total).toFixed(2));
    if (Math.abs(expected - actual) > 1.0) {
      flags.push('total_inconsistency');
      reasons.push(`Line total mismatch (expected ${expected}, billed ${actual})`);
    }
  }

  const prevPrice = matchResult?.matchedItem?.last_purchase_price ?? null;
  const priceComparison = comparePrices(prevPrice, line.unit_price, thresholdPct);

  if (priceComparison.priceChangePct !== null) {
    if (priceComparison.isIncrease && priceComparison.exceedsThreshold) {
      flags.push('price_increase');
      reasons.push(
        `Price increase of +${priceComparison.priceChangePct}% exceeds ${thresholdPct}% threshold`
      );
    } else if (priceComparison.isDecrease && priceComparison.exceedsThreshold) {
      flags.push('price_decrease');
      reasons.push(`Price decrease of ${priceComparison.priceChangePct}% detected`);
    }
  }

  return {
    flags,
    needsReview: flags.length > 0 || Boolean(matchResult?.needsReview),
    reasons,
    priceComparison,
  };
}

/**
 * Validates invoice-level header totals against sum of line totals.
 */
export function validateInvoiceTotals(extraction) {
  const lines = extraction?.line_items || [];
  const lineSum = lines.reduce((sum, l) => sum + Number(l.line_total || 0), 0);
  const subtotal = extraction?.subtotal !== null && extraction?.subtotal !== undefined
    ? Number(extraction.subtotal)
    : null;

  if (subtotal !== null && lines.length > 0 && Math.abs(lineSum - subtotal) > 2.0) {
    return {
      consistent: false,
      lineSum: Number(lineSum.toFixed(2)),
      subtotal,
      message: `Sum of line totals (${lineSum.toFixed(2)}) differs from invoice subtotal (${subtotal.toFixed(2)})`,
    };
  }

  return {
    consistent: true,
    lineSum: Number(lineSum.toFixed(2)),
    subtotal,
    message: null,
  };
}
