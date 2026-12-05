'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { InvoicePreview } from '@/components/invoices/InvoicePreview';
import { ExtractionResult } from '@/components/invoices/ExtractionResult';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reprocessing, setReprocessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/invoices/${id}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Invoice not found');
      setData(json);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReprocess() {
    setReprocessing(true);
    try {
      const res = await fetch(`/api/invoices/${id}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Re-processing failed');
      toast.success('Invoice re-processed successfully');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReprocessing(false);
    }
  }

  if (loading) return <LoadingSkeleton cards={2} rows={5} />;
  if (!data?.invoice) {
    return (
      <EmptyState
        title="Invoice not found"
        description="It may belong to another restaurant or has been removed."
        action={
          <Link href="/invoices">
            <Button size="sm">Back to Invoices</Button>
          </Link>
        }
      />
    );
  }

  const { invoice, lines, goodsReceipt, signedUrl } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/invoices">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-[#111318]">
                {invoice.invoice_number || invoice.file_name}
              </h1>
              <Badge variant={invoice.status === 'approved' ? 'success' : invoice.status === 'failed' ? 'destructive' : 'warning'}>
                {invoice.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-xs text-[#787c87]">{invoice.file_name}</p>
          </div>
        </div>

        {(invoice.status === 'uploaded' || invoice.status === 'failed') && (
          <Button variant="outline" size="sm" onClick={handleReprocess} disabled={reprocessing}>
            <RefreshCw className={`h-3.5 w-3.5 ${reprocessing ? 'animate-spin' : ''}`} />
            {reprocessing ? 'Processing...' : 'Run AI Extraction'}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Document Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <InvoicePreview
                fileUrl={signedUrl}
                fileType={invoice.file_type}
                fileName={invoice.file_name}
              />
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-7">
          <ExtractionResult
            invoice={invoice}
            lines={lines}
            goodsReceipt={goodsReceipt}
            onVerified={load}
          />
        </div>
      </div>
    </div>
  );
}
