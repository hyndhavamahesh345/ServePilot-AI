import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchInventoryItem,
  normalizeProductName,
  getUnitConversionFactor,
} from '../lib/matching/inventoryMatcher.js';

const INVENTORY = [
  { id: 'item-tom', name: 'Tomatoes', normalized_name: 'tomatoes', unit: 'kg', last_purchase_price: 25 },
  { id: 'item-rice', name: 'Basmati Rice', normalized_name: 'basmati rice', unit: 'kg', last_purchase_price: 92 },
  { id: 'item-oil', name: 'Cooking Oil', normalized_name: 'cooking oil', unit: 'ltr', last_purchase_price: 138 },
];

const ALIASES = [
  {
    restaurant_id: 'rest-1',
    supplier_id: 'sup-1',
    inventory_item_id: 'item-tom',
    alias_name: 'Tomato Fresh 25 KG',
    normalized_alias: 'tomato fresh 25 kg',
    conversion_factor: 25,
    alias_unit: 'bag',
  },
];

test('normalizeProductName strips pack sizes and descriptors', () => {
  assert.equal(normalizeProductName('Tomato Fresh 25 KG'), 'tomato');
  assert.equal(normalizeProductName('Basmati Rice Premium'), 'basmati rice');
});

test('getUnitConversionFactor converts known metric units and rejects unknown ones', () => {
  assert.equal(getUnitConversionFactor('kg', 'kg'), 1);
  assert.equal(getUnitConversionFactor('g', 'kg'), 0.001);
  assert.equal(getUnitConversionFactor('ml', 'ltr'), 0.001);
  assert.equal(getUnitConversionFactor('tin', 'ltr'), null);
});

test('matchInventoryItem matches exact, alias, normalized, and flags unknown', () => {
  const exact = matchInventoryItem({ description: 'Tomatoes', unit: 'kg' }, INVENTORY, ALIASES, 'sup-1');
  assert.equal(exact.method, 'exact');
  assert.equal(exact.matchedItem.id, 'item-tom');
  assert.equal(exact.needsReview, false);

  const alias = matchInventoryItem({ description: 'Tomato Fresh 25 KG', unit: 'bag' }, INVENTORY, ALIASES, 'sup-1');
  assert.equal(alias.method, 'alias');
  assert.equal(alias.matchedItem.id, 'item-tom');
  assert.equal(alias.unitConversionFactor, 25);

  const unknown = matchInventoryItem({ description: 'Truffle Infused Herb Mix', unit: 'pack' }, INVENTORY, ALIASES, 'sup-1');
  assert.equal(unknown.matchedItem, null);
  assert.equal(unknown.needsReview, true);
});
