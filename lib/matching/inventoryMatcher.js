/**
 * Inventory Matching Engine
 * Matches extracted invoice line descriptions to restaurant inventory items using:
 * 1. Exact name match
 * 2. Supplier-specific product aliases
 * 3. Normalized product names (stripping pack sizes / grades)
 * 4. Known unit conversions (never invents equivalences)
 * 5. Fuzzy token + Levenshtein candidate scoring
 */

const UNIT_SYNONYMS = {
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  l: 'ltr',
  ltr: 'ltr',
  ltrs: 'ltr',
  liter: 'ltr',
  liters: 'ltr',
  litre: 'ltr',
  litres: 'ltr',
  ml: 'ml',
  pcs: 'pcs',
  pc: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  pack: 'pack',
  packs: 'pack',
  tin: 'tin',
  tins: 'tin',
  bag: 'bag',
  bags: 'bag',
  crate: 'crate',
  crates: 'crate',
};

const KNOWN_UNIT_CONVERSIONS = {
  'g->kg': 0.001,
  'kg->g': 1000,
  'ml->ltr': 0.001,
  'ltr->ml': 1000,
};

export function normalizeUnit(unit) {
  if (!unit) return null;
  const clean = String(unit).trim().toLowerCase();
  return UNIT_SYNONYMS[clean] || clean;
}

export function getUnitConversionFactor(fromUnit, toUnit) {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!from || !to) return null;
  if (from === to) return 1;
  return KNOWN_UNIT_CONVERSIONS[`${from}->${to}`] ?? null;
}

export function normalizeProductName(name) {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .replace(/\b\d+(\.\d+)?\s*(kg|kgs|g|gm|gms|l|ltr|ml|pack|tin|bag|crate)\b/gi, ' ')
    .replace(/\b(fresh|grade\s*a|premium|organic|imported|desi|red|white)\b/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSimilarity(a, b) {
  const tokensA = new Set(a.split(' ').filter(Boolean));
  const tokensB = new Set(b.split(' ').filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection += 1;
    else {
      // Singular/plural stem check (e.g. tomato vs tomatoes, onion vs onions)
      for (const tb of tokensB) {
        if (
          (t.length > 3 && tb.startsWith(t)) ||
          (tb.length > 3 && t.startsWith(tb))
        ) {
          intersection += 0.85;
          break;
        }
      }
    }
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Matches a single invoice line against restaurant inventory and supplier aliases.
 * @param {object} line - Extracted invoice line
 * @param {Array} inventoryItems - Restaurant inventory_items rows
 * @param {Array} aliases - Restaurant product_aliases rows
 * @param {string|null} supplierId
 * @returns {{
 *   matchedItem: object|null,
 *   confidence: number,
 *   method: string,
 *   unitConversionFactor: number|null,
 *   unitMismatch: boolean,
 *   needsReview: boolean
 * }}
 */
export function matchInventoryItem(line, inventoryItems = [], aliases = [], supplierId = null) {
  const rawDesc = (line?.description || '').trim();
  const rawLower = rawDesc.toLowerCase();
  const normDesc = normalizeProductName(rawDesc);

  // 1. Exact name match
  const exact = inventoryItems.find((item) => item.name.trim().toLowerCase() === rawLower);
  if (exact) {
    const conv = getUnitConversionFactor(line.unit, exact.unit);
    return {
      matchedItem: exact,
      confidence: 0.99,
      method: 'exact',
      unitConversionFactor: conv,
      unitMismatch: Boolean(line.unit && exact.unit && conv === null),
      needsReview: Boolean(line.unit && exact.unit && conv === null),
    };
  }

  // 2. Supplier-specific alias match (or restaurant-wide alias)
  const aliasMatch = aliases.find((a) => {
    const matchesSupplier = !a.supplier_id || !supplierId || a.supplier_id === supplierId;
    return (
      matchesSupplier &&
      (a.normalized_alias === rawLower ||
        normalizeProductName(a.alias_name) === normDesc)
    );
  });

  if (aliasMatch) {
    const item = inventoryItems.find((i) => i.id === aliasMatch.inventory_item_id) || null;
    if (item) {
      const conv = aliasMatch.conversion_factor ? Number(aliasMatch.conversion_factor) : getUnitConversionFactor(line.unit, item.unit);
      return {
        matchedItem: item,
        confidence: 0.95,
        method: 'alias',
        unitConversionFactor: conv,
        unitMismatch: false,
        needsReview: false,
      };
    }
  }

  // 3. Normalized name match
  const normalizedMatch = inventoryItems.find(
    (item) =>
      item.normalized_name === normDesc ||
      normalizeProductName(item.name) === normDesc
  );
  if (normalizedMatch) {
    const conv = getUnitConversionFactor(line.unit, normalizedMatch.unit);
    const unitMismatch = Boolean(line.unit && normalizedMatch.unit && conv === null);
    return {
      matchedItem: normalizedMatch,
      confidence: 0.92,
      method: 'normalized',
      unitConversionFactor: conv,
      unitMismatch,
      needsReview: unitMismatch,
    };
  }

  // 4. Fuzzy candidate scoring
  let bestItem = null;
  let bestScore = 0;

  for (const item of inventoryItems) {
    const itemNorm = normalizeProductName(item.name);
    const score = tokenSimilarity(normDesc, itemNorm);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore >= 0.45) {
    const conv = getUnitConversionFactor(line.unit, bestItem.unit);
    const unitMismatch = Boolean(line.unit && bestItem.unit && conv === null);
    const confidence = Number(Math.min(0.89, bestScore).toFixed(2));
    return {
      matchedItem: bestItem,
      confidence,
      method: 'fuzzy',
      unitConversionFactor: conv,
      unitMismatch,
      // Require human review for fuzzy matches below 0.85 or unit mismatches
      needsReview: confidence < 0.85 || unitMismatch,
    };
  }

  // 5. No confident match -> Unknown product
  return {
    matchedItem: null,
    confidence: Number(bestScore.toFixed(2)),
    method: 'none',
    unitConversionFactor: null,
    unitMismatch: false,
    needsReview: true,
  };
}
