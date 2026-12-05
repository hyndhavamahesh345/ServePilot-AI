'use client';

import { FileText } from 'lucide-react';

export function InvoicePreview({ fileUrl, fileType, fileName }) {
  if (!fileUrl) {
    return (
      <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
        <FileText className="h-10 w-10 mb-2" />
        <p className="text-xs">No document preview available</p>
      </div>
    );
  }

  const isPdf = fileType === 'application/pdf' || fileName?.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <iframe
          src={fileUrl}
          title={fileName || 'Invoice PDF Preview'}
          className="h-[460px] w-full bg-white"
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5 p-2 flex items-center justify-center">
      <img
        src={fileUrl}
        alt={fileName || 'Invoice Preview'}
        className="max-h-[460px] w-auto rounded-lg object-contain"
      />
    </div>
  );
}
