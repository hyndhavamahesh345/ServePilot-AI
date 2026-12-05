'use client';

import { useCallback, useEffect, useState } from 'react';
import { Truck, Plus, Edit2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label } from '@/components/ui/input';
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

export default function SuppliersPage() {
  const { restaurant } = useRestaurant();
  const initialSup = getCached(restaurant?.id, 'suppliers');
  const [suppliers, setSuppliers] = useState(initialSup?.suppliers || []);
  const [loading, setLoading] = useState(!initialSup);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    contact_name: '',
    email: '',
    phone: '',
    gstin: '',
    payment_terms: 'Net 15',
  });

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const load = useCallback(async () => {
    const hit = getCached(restaurant?.id, 'suppliers');
    if (hit) {
      setSuppliers(hit.suppliers || []);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const data = await fetchWithCache(restaurant?.id, 'suppliers', '/api/suppliers');
      setSuppliers(data.suppliers || []);
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [restaurant?.id]);

  useEffect(() => {
    load();
  }, [load, restaurant?.id]);

  function openAdd() {
    setEditing(null);
    setForm({
      name: '',
      contact_name: '',
      email: '',
      phone: '',
      gstin: '',
      payment_terms: 'Net 15',
    });
    setFormOpen(true);
  }

  function openEdit(sup) {
    setEditing(sup);
    setForm({
      name: sup.name || '',
      contact_name: sup.contact_name || '',
      email: sup.email || '',
      phone: sup.phone || '',
      gstin: sup.gstin || '',
      payment_terms: sup.payment_terms || 'Net 15',
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/suppliers/${editing.id}` : '/api/suppliers';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to save supplier');
      toast.success(editing ? 'Supplier updated' : 'Supplier added');
      setFormOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(sup) {
    setDetailOpen(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/suppliers/${sup.id}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load supplier details');
      setDetailData(json);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const currency = restaurant?.currency || 'INR';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">Suppliers</h1>
          <p className="text-sm text-[#575b66]">
            Dummy supplier directory, GSTIN records, and purchase history
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Supplier
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton cards={3} rows={4} />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No suppliers yet"
          description="Add synthetic suppliers to link invoices and purchase orders."
          action={<Button size="sm" onClick={openAdd}>Add Supplier</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {suppliers.map((sup) => (
            <Card key={sup.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>{sup.name}</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">
                    GSTIN: <span className="font-mono">{sup.gstin || '—'}</span> •{' '}
                    {sup.payment_terms}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openDetails(sup)} title="View history">
                    <Eye className="h-4 w-4 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(sup)} title="Edit supplier">
                    <Edit2 className="h-4 w-4 text-slate-500" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-[#575b66]">
                  <div>
                    <span className="text-[#787c87]">Contact:</span> {sup.contact_name || '—'}
                  </div>
                  <div>
                    <span className="text-[#787c87]">Phone:</span> {sup.phone || '—'}
                  </div>
                  <div className="col-span-2 truncate">
                    <span className="text-[#787c87]">Email:</span> {sup.email || '—'}
                  </div>
                </div>

                <div className="border-t border-[#111318]/8 pt-2.5">
                  <p className="text-[11px] font-medium text-[#787c87] mb-1.5">
                    Supplied Products ({sup.suppliedProducts?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(sup.suppliedProducts || []).length === 0 ? (
                      <span className="text-[#787c87]">No linked ingredients</span>
                    ) : (
                      sup.suppliedProducts.map((p) => (
                        <Badge key={p.id} variant="secondary">
                          {p.name} ({formatCurrency(p.last_purchase_price, currency)}/{p.unit})
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#111318]/8 pt-2.5 text-[#575b66]">
                  <span>
                    Last Invoice:{' '}
                    <strong className="text-[#111318]">
                      {sup.lastInvoice?.invoice_number || 'None'}
                    </strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    {sup.lastInvoice
                      ? `${formatCurrency(sup.lastInvoice.grand_total, currency)} · ${formatDate(sup.lastInvoice.invoice_date)}`
                      : `${sup.invoiceCount} total`}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Supplier Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent onClose={() => setFormOpen(false)}>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Supplier' : 'Add Demo Supplier'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label>Supplier Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Contact Name</Label>
                <Input
                  value={form.contact_name}
                  onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Dummy GSTIN</Label>
                <Input
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Supplier'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Supplier Purchase & Price History Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl" onClose={() => setDetailOpen(false)}>
          <DialogHeader>
            <DialogTitle>{detailData?.supplier?.name || 'Supplier'} — Purchase History</DialogTitle>
          </DialogHeader>
          {!detailData ? (
            <LoadingSkeleton cards={0} rows={4} />
          ) : detailData.invoices.length === 0 ? (
            <p className="text-xs text-slate-500">No invoices recorded for this supplier.</p>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {detailData.invoices.map((inv) => (
                <div key={inv.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {inv.invoice_number || 'Pending #'} ({formatDate(inv.invoice_date)})
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(inv.grand_total, inv.currency || currency)}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600">
                    {(inv.invoice_lines || []).map((l) => (
                      <div key={l.id} className="flex justify-between">
                        <span>{l.raw_description}</span>
                        <span>
                          {l.quantity} {l.unit} @ {formatCurrency(l.unit_price, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
