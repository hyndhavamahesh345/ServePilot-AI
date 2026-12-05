import { z } from 'zod';

export const ALLOWED_INVOICE_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];

export const MAX_INVOICE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateInvoiceFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }
  const type = (file.type || '').toLowerCase();
  if (!ALLOWED_INVOICE_MIME_TYPES.includes(type)) {
    return {
      valid: false,
      error: 'Unsupported file type. Only PDF, JPG, JPEG, and PNG files are allowed.',
    };
  }
  if (file.size > MAX_INVOICE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 10 MB maximum size limit.',
    };
  }
  return { valid: true, error: null };
}

export const InvoiceLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  unit_price: z.number().nullable(),
  tax_rate: z.number().nullable().optional().default(null),
  line_total: z.number().nullable(),
  hsn_code: z.string().nullable().optional().default(null),
  confidence: z.number().min(0).max(1).nullable().optional().default(null),
});

export const InvoiceExtractionSchema = z.object({
  supplier_name: z.string().nullable(),
  supplier_gstin: z.string().nullable().optional().default(null),
  invoice_number: z.string().nullable(),
  invoice_date: z.string().nullable(),
  currency: z.string().nullable().default('INR'),
  subtotal: z.number().nullable(),
  tax_total: z.number().nullable(),
  grand_total: z.number().nullable(),
  unreadable_fields: z.array(z.string()).optional().default([]),
  line_items: z.array(InvoiceLineSchema).default([]),
});
