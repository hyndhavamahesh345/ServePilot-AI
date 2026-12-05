'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { InvoiceUpload } from '@/components/invoices/InvoiceUpload';
import { Button } from '@/components/ui/button';

export default function NewInvoicePage() {
  const [suppliers, setSuppliers] = useState([]);

  useEffect(() => {
    fetch('/api/suppliers', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { suppliers: [] }))
      .then((d) => setSuppliers(d.suppliers || []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/invoices">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">
            Upload &amp; process invoice
          </h1>
          <p className="text-sm text-[#575b66]">
            Upload a supplier PDF or photo to run AI extraction and inventory matching
          </p>
        </div>
      </div>

      <InvoiceUpload suppliers={suppliers} />
    </div>
  );
}
