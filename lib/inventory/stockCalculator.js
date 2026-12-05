/**
 * Deterministic Low-Stock & Purchase Order Requirement Calculator.
 * Required quantity = Target stock - Available stock
 */

export function calculateStockRequirements(inventoryItems = []) {
  const lowStock = [];

  for (const item of inventoryItems) {
    const available = Number(item.available_quantity ?? 0);
    const minimum = Number(item.minimum_stock ?? 0);
    const target = Number(item.target_stock ?? minimum * 2);

    if (available <= minimum) {
      const requiredQty = Math.max(0, Number((target - available).toFixed(3)));
      if (requiredQty > 0) {
        const unitPrice = Number(item.last_purchase_price ?? 0);
        const estimatedLineTotal = Number((requiredQty * unitPrice).toFixed(2));
        lowStock.push({
          inventory_item_id: item.id,
          name: item.name,
          unit: item.unit,
          available_quantity: available,
          minimum_stock: minimum,
          target_stock: target,
          required_quantity: requiredQty,
          estimated_unit_price: unitPrice,
          estimated_line_total: estimatedLineTotal,
          preferred_supplier_id: item.preferred_supplier_id || null,
        });
      }
    }
  }

  // Group by preferred_supplier_id for clean PO drafting
  const grouped = new Map();
  for (const req of lowStock) {
    const key = req.preferred_supplier_id || 'unassigned';
    if (!grouped.has(key)) {
      grouped.set(key, {
        supplier_id: req.preferred_supplier_id,
        lines: [],
        estimated_total: 0,
      });
    }
    const group = grouped.get(key);
    group.lines.push(req);
    group.estimated_total = Number((group.estimated_total + req.estimated_line_total).toFixed(2));
  }

  return {
    lowStockItems: lowStock,
    draftGroups: Array.from(grouped.values()),
  };
}
