'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, Plus, Search, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { getCached, fetchWithCache } from '@/lib/utils/clientCache';

const STATUS_BADGE = {
  uploaded: 'secondary',
  processing: 'info',
  extracted: 'info',
  needs_review: 'warning',
  approved: 'success',
  rejected: 'destructive',
  failed: 'destructive',
};

export default function InvoicesPage() {
  const { restaurant } = useRestaurant();
  const [q, setQ] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const cacheKey = `invoices:${q}:${supplierFilter}:${statusFilter}`;
  const initialInv = getCached(restaurant?.id, q || supplierFilter || statusFilter ? cacheKey : 'invoices:');
  const initialSup = getCached(restaurant?.id, 'suppliers');

  const [invoices, setInvoices] = useState(initialInv?.invoices || []);
  const [suppliers, setSuppliers] = useState(initialSup?.suppliers || []);
  const [loading, setLoading] = useState(!initialInv);

  const loadInvoices = useCallback(async () => {
    const key = q || supplierFilter || statusFilter ? `invoices:${q}:${supplierFilter}:${statusFilter}` : 'invoices:';
    const hit = getCached(restaurant?.id, key);
    if (hit) {
      setInvoices(hit.invoices || []);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (supplierFilter) params.set('supplier_id', supplierFilter);
      if (statusFilter) params.set('status', statusFilter);

      const [invData, supData] = await Promise.all([
        fetchWithCache(restaurant?.id, key, `/api/invoices?${params.toString()}`),
        fetchWithCache(restaurant?.id, 'suppliers', '/api/suppliers').catch(() => null),
      ]);

      setInvoices(invData.invoices || []);
      if (supData?.suppliers) setSuppliers(supData.suppliers);
    } catch (err) {
      if (!hit) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, supplierFilter, statusFilter, restaurant?.id]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices, restaurant?.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">Invoices</h1>
          <p className="text-sm text-[#575b66]">
            Upload supplier PDFs or photos for extraction and price verification
          </p>
        </div>
        <Link href="/invoices/new">
          <Button>
            <Plus className="h-4 w-4" />
            Upload Invoice
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by invoice number or file name..."
                className="pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
            >
              <option value="">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="uploaded">Uploaded</option>
              <option value="processing">Processing</option>
              <option value="extracted">Extracted</option>
              <option value="needs_review">Needs Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="failed">Failed</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton cards={0} rows={6} />
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices found"
          description="Upload a supplier invoice PDF or photo to start automated extraction."
          action={
            <Link href="/invoices/new">
              <Button size="sm">Upload Invoice</Button>
            </Link>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#111318]/8 bg-[#FAF9F6] text-xs text-[#787c87]">
                  <th className="px-5 py-3 font-medium">Invoice #</th>
                  <th className="px-5 py-3 font-medium">Supplier</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111318]/6">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#111318]">
                        {inv.invoice_number || 'Pending extraction'}
                      </p>
                      <p className="text-xs text-[#787c87] truncate max-w-[200px]">
                        {inv.file_name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-[#575b66]">
                      {inv.suppliers?.name || inv.extracted_supplier_name || 'Unassigned'}
                    </td>
                    <td className="px-5 py-3.5 font-mono tabular-nums text-xs text-[#575b66]">
                      {formatDate(inv.invoice_date || inv.created_at)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold font-mono tabular-nums text-[#111318]">
                      {formatCurrency(inv.grand_total, inv.currency || restaurant?.currency || 'INR')}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_BADGE[inv.status] || 'secondary'}>
                        {inv.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link href={`/invoices/${inv.id}`}>
                        <Button variant="outline" size="sm">
                          Open <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
