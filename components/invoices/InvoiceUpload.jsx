'use client';

import { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  UploadCloud,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label, Select } from '@/components/ui/input';
import { InvoicePreview } from '@/components/invoices/InvoicePreview';
import { validateInvoiceFile } from '@/lib/validations/invoice';

async function extractPdfClientSide(file) {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  const maxPages = Math.min(pdf.numPages, 5);
  for (let i = 1; i <= maxPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(' ');
    fullText += `\n--- Page ${i} ---\n${pageText}`;
  }

  // If PDF is scanned (very little selectable text), render page 1 to PNG data URL for multimodal vision
  let imageDataUrl = null;
  if (fullText.trim().length < 40 && pdf.numPages >= 1) {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    imageDataUrl = canvas.toDataURL('image/png');
  }

  return { extractedText: fullText.trim(), imageDataUrl };
}

export function InvoiceUpload({ suppliers = [] }) {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [supplierId, setSupplierId] = useState('');
  const [step, setStep] = useState('idle'); // idle | uploading | extracting | done | error
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const onDrop = useCallback((acceptedFiles) => {
    const selected = acceptedFiles?.[0];
    if (!selected) return;

    const check = validateInvoiceFile(selected);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setStep('idle');
    setErrorMsg('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
  });

  async function handleUploadAndProcess() {
    if (!file) {
      toast.error('Please select an invoice file first.');
      return;
    }

    setErrorMsg('');
    setStep('uploading');

    try {
      // 1. Upload to private Supabase Storage
      const formData = new FormData();
      formData.append('file', file);
      if (supplierId) formData.append('supplier_id', supplierId);

      const uploadRes = await fetch('/api/invoices', {
        method: 'POST',
        body: formData,
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Failed to upload invoice');
      }

      const invoiceId = uploadData.invoice.id;

      // 2. Prepare PDF text/image for AI extraction
      setStep('extracting');
      let extractedText = null;
      let imageDataUrl = null;

      if (file.type === 'application/pdf') {
        try {
          const pdfRes = await extractPdfClientSide(file);
          extractedText = pdfRes.extractedText;
          imageDataUrl = pdfRes.imageDataUrl;
        } catch (pdfErr) {
          console.warn('PDF.js extraction fallback:', pdfErr);
        }
      }

      // 3. Call server-side AI extraction & matching pipeline
      const processRes = await fetch(`/api/invoices/${invoiceId}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ extractedText, imageDataUrl }),
      });

      const processData = await processRes.json().catch(() => ({}));
      if (!processRes.ok) {
        throw new Error(processData.error || 'AI invoice processing failed');
      }

      setStep('done');
      toast.success('Invoice extracted and matched successfully!');
      router.push(`/invoices/${invoiceId}`);
    } catch (err) {
      setStep('error');
      setErrorMsg(err.message || 'Processing failed');
      toast.error(err.message || 'Processing failed');
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>1. Select &amp; Upload Document</CardTitle>
          <CardDescription>
            Supports PDF, JPG, JPEG, and PNG up to 10 MB. Stored in private tenant storage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!file ? (
            <div
              {...getRootProps()}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
                isDragActive
                  ? 'border-[#0F766E] bg-[#0F766E]/10'
                  : 'border-[#111318]/15 bg-[#FAF9F6] hover:border-[#0F766E]/50 hover:bg-[#FAF9F6]'
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0F766E]/25 bg-[#0F766E]/10 text-[#0F766E] mb-3">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#111318]">
                Drag &amp; drop supplier invoice here
              </p>
              <p className="mt-1 text-xs text-[#787c87]">
                or click to browse files (PDF, PNG, JPG)
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-[#111318]/12 bg-[#FAF9F6] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F766E]/15 text-[#0F766E]">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#111318]">{file.name}</p>
                  <p className="text-xs text-[#787c87]">
                    {(file.size / 1024).toFixed(1)} KB · {file.type}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={step === 'uploading' || step === 'extracting'}
                onClick={() => {
                  setFile(null);
                  setPreviewUrl(null);
                  setStep('idle');
                  setErrorMsg('');
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="supplier-select">Supplier (Optional — AI will auto-detect)</Label>
            <Select
              id="supplier-select"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              disabled={step === 'uploading' || step === 'extracting'}
            >
              <option value="">Auto-detect from invoice</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          {/* Processing Status Indicator */}
          {step !== 'idle' && (
            <div
              className={`rounded-xl border p-4 text-xs space-y-2 ${
                step === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : step === 'done'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-teal-200 bg-teal-50 text-teal-800'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {step === 'uploading' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading document to private tenant storage...
                  </>
                )}
                {step === 'extracting' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running AI extraction, inventory matching &amp; price validation...
                  </>
                )}
                {step === 'done' && (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Extraction &amp; matching complete! Redirecting...
                  </>
                )}
                {step === 'error' && (
                  <>
                    <AlertCircle className="h-4 w-4" />
                    {errorMsg}
                  </>
                )}
              </div>
            </div>
          )}

          <Button
            type="button"
            className="w-full"
            disabled={!file || step === 'uploading' || step === 'extracting'}
            onClick={handleUploadAndProcess}
          >
            <Sparkles className="h-4 w-4" />
            {step === 'uploading'
              ? 'Uploading...'
              : step === 'extracting'
              ? 'Processing with AI...'
              : 'Upload & Start AI Processing'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Document Preview</CardTitle>
          <CardDescription>Verify readability before running AI extraction</CardDescription>
        </CardHeader>
        <CardContent>
          <InvoicePreview
            fileUrl={previewUrl}
            fileType={file?.type}
            fileName={file?.name}
          />
        </CardContent>
      </Card>
    </div>
  );
}
