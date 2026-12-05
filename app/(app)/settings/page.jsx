'use client';

import { useCallback, useEffect, useState } from 'react';
import { Save, ShieldCheck, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/input';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { getCached, fetchWithCache, clearRestaurantCache } from '@/lib/utils/clientCache';

export default function SettingsPage() {
  const { restaurant: ctxRestaurant, refresh } = useRestaurant();
  const initialSet = getCached(ctxRestaurant?.id, 'settings');
  const [loading, setLoading] = useState(!initialSet);
  const [saving, setSaving] = useState(false);
  const [role, setRole] = useState(initialSet?.role || 'Viewer');
  const [members, setMembers] = useState(initialSet?.members || []);
  const [form, setForm] = useState(() => {
    const r = initialSet?.restaurant;
    return {
      name: r?.name || '',
      location: r?.location || '',
      address: r?.address || '',
      gstin: r?.gstin || '',
      currency: r?.currency || 'INR',
      price_change_threshold_pct: String(r?.price_change_threshold_pct ?? 10),
      auto_draft_po: Boolean(r?.auto_draft_po ?? true),
      is_demo: Boolean(r?.is_demo ?? true),
    };
  });

  const load = useCallback(async () => {
    const hit = getCached(ctxRestaurant?.id, 'settings');
    if (hit) {
      const r = hit.restaurant;
      setRole(hit.role);
      setMembers(hit.members || []);
      setForm({
        name: r.name || '',
        location: r.location || '',
        address: r.address || '',
        gstin: r.gstin || '',
        currency: r.currency || 'INR',
        price_change_threshold_pct: String(r.price_change_threshold_pct ?? 10),
        auto_draft_po: Boolean(r.auto_draft_po),
        is_demo: Boolean(r.is_demo),
      });
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const data = await fetchWithCache(ctxRestaurant?.id, 'settings', '/api/settings');
      const r = data.restaurant;
      setRole(data.role);
      setMembers(data.members || []);
      setForm({
        name: r.name || '',
        location: r.location || '',
        address: r.address || '',
        gstin: r.gstin || '',
        currency: r.currency || 'INR',
        price_change_threshold_pct: String(r.price_change_threshold_pct ?? 10),
        auto_draft_po: Boolean(r.auto_draft_po),
        is_demo: Boolean(r.is_demo),
      });
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [ctxRestaurant?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const canEdit = role === 'Owner' || role === 'Admin';

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');
      clearRestaurantCache(ctxRestaurant?.id);
      toast.success('Restaurant settings saved');
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton cards={0} rows={6} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">Settings</h1>
        <p className="text-sm text-[#575b66]">
          Configure restaurant profile, price alert thresholds, and team membership roles
        </p>
      </div>

      {form.is_demo && (
        <div className="flex items-start gap-3 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/10 p-4 text-xs text-[#111318]">
          <Info className="h-4 w-4 shrink-0 text-[#0F766E] mt-0.5" />
          <div>
            <p className="font-semibold text-[#111318]">Demo Mode Active</p>
            <p className="mt-0.5 text-[#575b66]">
              This workspace uses synthetic restaurant, supplier, and invoice data only. No
              external supplier orders or payments are connected.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Restaurant Profile &amp; Location</CardTitle>
            <CardDescription>Tenant-specific business details</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Restaurant Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!canEdit}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Location / Branch</Label>
              <Input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                disabled={!canEdit}
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Street Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                disabled={!canEdit}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Dummy GSTIN</Label>
              <Input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                disabled={!canEdit}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Default Currency</Label>
              <Select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                disabled={!canEdit}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock Thresholds &amp; Invoice Preferences</CardTitle>
            <CardDescription>
              Control when the AI agent flags price variances and drafts purchase orders
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Price Change Warning Threshold (%)</Label>
              <Input
                type="number"
                step="0.5"
                min="1"
                max="100"
                value={form.price_change_threshold_pct}
                onChange={(e) =>
                  setForm({ ...form, price_change_threshold_pct: e.target.value })
                }
                disabled={!canEdit}
              />
            </div>
            <div className="flex items-center gap-2.5 pt-5">
              <input
                id="auto-draft-po"
                type="checkbox"
                checked={form.auto_draft_po}
                onChange={(e) => setForm({ ...form, auto_draft_po: e.target.checked })}
                disabled={!canEdit}
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              <Label htmlFor="auto-draft-po" className="cursor-pointer">
                Allow Low-Stock Agent to generate PO drafts automatically
              </Label>
            </div>
          </CardContent>
        </Card>

        {canEdit && (
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        )}
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Team Members &amp; Roles</CardTitle>
          <CardDescription>
            Users authorized to access this restaurant under PostgreSQL RLS
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-[#111318]/8 bg-[#FAF9F6] p-3 text-sm"
            >
              <div>
                <p className="font-medium text-[#111318]">
                  {m.profiles?.full_name || 'User'}
                </p>
                <p className="text-xs text-[#787c87]">{m.profiles?.email}</p>
              </div>
              <Badge variant="default">
                <ShieldCheck className="h-3 w-3" />
                {m.role}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
