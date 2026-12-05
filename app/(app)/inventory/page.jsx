'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Package, Plus, Search, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { InventoryTable } from '@/components/inventory/InventoryTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { getCached, fetchWithCache } from '@/lib/utils/clientCache';

export default function InventoryPage() {
  const { restaurant } = useRestaurant();
  const initialInv = getCached(restaurant?.id, 'inventory');
  const initialSup = getCached(restaurant?.id, 'suppliers');

  const [items, setItems] = useState(initialInv?.items || []);
  const [suppliers, setSuppliers] = useState(initialSup?.suppliers || []);
  const [currency, setCurrency] = useState(initialInv?.currency || 'INR');
  const [loading, setLoading] = useState(!initialInv);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');

  // Add/Edit Dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Produce',
    unit: 'kg',
    available_quantity: '0',
    minimum_stock: '10',
    target_stock: '30',
    last_purchase_price: '0',
    preferred_supplier_id: '',
  });
  const [saving, setSaving] = useState(false);

  // History Dialog
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState(null);

  const load = useCallback(async () => {
    const hit = getCached(restaurant?.id, 'inventory');
    if (hit) {
      setItems(hit.items || []);
      setCurrency(hit.currency || 'INR');
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const [invJson, supJson] = await Promise.all([
        fetchWithCache(restaurant?.id, 'inventory', '/api/inventory'),
        fetchWithCache(restaurant?.id, 'suppliers', '/api/suppliers').catch(() => null),
      ]);
      setItems(invJson.items || []);
      setCurrency(invJson.currency || 'INR');
      if (supJson?.suppliers) setSuppliers(supJson.suppliers);
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [restaurant?.id]);

  useEffect(() => {
    load();
  }, [load, restaurant?.id]);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (categoryFilter && item.category !== categoryFilter) {
        return false;
      }
      if (stockFilter === 'low') {
        return Number(item.available_quantity) <= Number(item.minimum_stock);
      }
      if (stockFilter === 'healthy') {
        return Number(item.available_quantity) > Number(item.minimum_stock);
      }
      return true;
    });
  }, [items, search, categoryFilter, stockFilter]);

  function openAdd() {
    setEditingItem(null);
    setForm({
      name: '',
      category: 'Produce',
      unit: 'kg',
      available_quantity: '0',
      minimum_stock: '10',
      target_stock: '30',
      last_purchase_price: '0',
      preferred_supplier_id: '',
    });
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      available_quantity: String(item.available_quantity),
      minimum_stock: String(item.minimum_stock),
      target_stock: String(item.target_stock),
      last_purchase_price: String(item.last_purchase_price),
      preferred_supplier_id: item.preferred_supplier_id || '',
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingItem ? `/api/inventory/${editingItem.id}` : '/api/inventory';
      const method = editingItem ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to save ingredient');
      toast.success(editingItem ? 'Ingredient updated' : 'Ingredient added');
      setFormOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(item) {
    setHistoryOpen(true);
    setHistoryData(null);
    try {
      const res = await fetch(`/api/inventory/${item.id}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load history');
      setHistoryData(json);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">Inventory</h1>
          <p className="text-sm text-[#575b66]">
            Track ingredient stock levels, thresholds, and verified stock movements
          </p>
        </div>
        <div className="flex items-center gap-2">
          {items.some((i) => Number(i.available_quantity) <= Number(i.minimum_stock)) && (
            <Link href="/purchase-orders">
              <Button variant="outline">
                <ShoppingCart className="h-4 w-4" />
                Draft Restock POs
              </Button>
            </Link>
          )}
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add Ingredient
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search ingredients..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
              <option value="">All Stock Status</option>
              <option value="low">Low / Out of Stock</option>
              <option value="healthy">Healthy Stock</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton cards={0} rows={6} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No inventory items found"
          description="Add ingredients to start tracking stock levels and invoice matches."
          action={<Button size="sm" onClick={openAdd}>Add Ingredient</Button>}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <InventoryTable
              items={filteredItems}
              currency={currency}
              onEdit={openEdit}
              onViewHistory={openHistory}
            />
          </CardContent>
        </Card>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent onClose={() => setFormOpen(false)}>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Ingredient' : 'Add Ingredient'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label>Product Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="ltr">ltr</option>
                  <option value="pcs">pcs</option>
                  <option value="pack">pack</option>
                </Select>
              </div>
              {!editingItem && (
                <div className="space-y-1">
                  <Label>Initial Quantity</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.available_quantity}
                    onChange={(e) => setForm({ ...form, available_quantity: e.target.value })}
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label>Minimum Stock</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.minimum_stock}
                  onChange={(e) => setForm({ ...form, minimum_stock: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Target Stock</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.target_stock}
                  onChange={(e) => setForm({ ...form, target_stock: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Last Purchase Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.last_purchase_price}
                  onChange={(e) => setForm({ ...form, last_purchase_price: e.target.value })}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Preferred Supplier</Label>
                <Select
                  value={form.preferred_supplier_id}
                  onChange={(e) => setForm({ ...form, preferred_supplier_id: e.target.value })}
                >
                  <option value="">None</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Ingredient'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stock & Price History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl" onClose={() => setHistoryOpen(false)}>
          <DialogHeader>
            <DialogTitle>
              {historyData?.item?.name || 'Ingredient'} — Stock &amp; Price History
            </DialogTitle>
          </DialogHeader>
          {!historyData ? (
            <LoadingSkeleton cards={0} rows={4} />
          ) : (
            <div className="space-y-5 max-h-[65vh] overflow-y-auto pr-1">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Stock Movements
                </h4>
                {historyData.movements.length === 0 ? (
                  <p className="text-xs text-slate-400">No stock movements recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {historyData.movements.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-slate-800">
                            {m.movement_type.toUpperCase()} ({Number(m.quantity_delta) > 0 ? '+' : ''}
                            {m.quantity_delta} {historyData.item.unit})
                          </p>
                          <p className="text-slate-500">{m.notes}</p>
                        </div>
                        <span className="text-slate-400">{formatDate(m.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Recent Purchases &amp; Price History
                </h4>
                {historyData.purchases.length === 0 ? (
                  <p className="text-xs text-slate-400">No invoice purchase history yet.</p>
                ) : (
                  <div className="space-y-2">
                    {historyData.purchases.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-slate-800">
                            {p.invoices?.invoice_number || 'Invoice'} •{' '}
                            {p.invoices?.suppliers?.name || 'Supplier'}
                          </p>
                          <p className="text-slate-500">
                            {p.quantity} {p.unit} @ {formatCurrency(p.unit_price, currency)}
                          </p>
                        </div>
                        <span className="text-slate-400">
                          {formatDate(p.invoices?.invoice_date || p.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
