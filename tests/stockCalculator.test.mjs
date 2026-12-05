import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStockRequirements } from '../lib/inventory/stockCalculator.js';

test('calculateStockRequirements computes Target - Available and groups by supplier', () => {
  const items = [
    {
      id: '1',
      name: 'Tomatoes',
      unit: 'kg',
      available_quantity: 8,
      minimum_stock: 15,
      target_stock: 40,
      last_purchase_price: 25,
      preferred_supplier_id: 'sup-a',
    },
    {
      id: '2',
      name: 'Chicken Breast',
      unit: 'kg',
      available_quantity: 6,
      minimum_stock: 12,
      target_stock: 30,
      last_purchase_price: 240,
      preferred_supplier_id: 'sup-a',
    },
    {
      id: '3',
      name: 'Basmati Rice',
      unit: 'kg',
      available_quantity: 50,
      minimum_stock: 20,
      target_stock: 80,
      last_purchase_price: 92,
      preferred_supplier_id: 'sup-b',
    },
  ];

  const { lowStockItems, draftGroups } = calculateStockRequirements(items);
  assert.equal(lowStockItems.length, 2);
  assert.equal(lowStockItems[0].required_quantity, 32); // 40 - 8
  assert.equal(lowStockItems[1].required_quantity, 24); // 30 - 6

  assert.equal(draftGroups.length, 1);
  assert.equal(draftGroups[0].supplier_id, 'sup-a');
  assert.equal(draftGroups[0].estimated_total, 32 * 25 + 24 * 240);
});
