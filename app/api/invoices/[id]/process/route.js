import { NextResponse } from 'next/server';
import { requireRestaurantContext } from '@/lib/supabase/auth';
import { extractInvoiceWithAI } from '@/lib/ai/extractInvoice';
import { matchInventoryItem } from '@/lib/matching/inventoryMatcher';
import { detectLineDiscrepancies, validateInvoiceTotals } from '@/lib/pricing/validator';
import { recordAgentActivity } from '@/lib/agent/activity';

export async function POST(request, { params }) {
  const { id } = await params;
  let supabase;
  let restaurant;

  try {
    const requestedId = request.headers.get('x-restaurant-id');
    const ctx = await requireRestaurantContext(requestedId, ['Owner', 'Admin', 'Manager']);
    supabase = ctx.supabase;
    restaurant = ctx.restaurant;

    const body = await request.json().catch(() => ({}));
    const { extractedText = null, imageDataUrl = null } = body;

    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', id)
      .eq('restaurant_id', restaurant.id)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Mark processing
    await supabase
      .from('invoices')
      .update({ status: 'processing', processing_error: null })
      .eq('id', invoice.id)
      .eq('restaurant_id', restaurant.id);

    // If imageDataUrl wasn't passed from client preview and file is an image, download from private storage
    let resolvedImageDataUrl = imageDataUrl;
    if (!resolvedImageDataUrl && invoice.file_type?.startsWith('image/')) {
      const { data: fileBlob, error: dlErr } = await supabase.storage
        .from('invoices')
        .download(invoice.file_path);
      if (!dlErr && fileBlob) {
        const arrBuf = await fileBlob.arrayBuffer();
        const b64 = Buffer.from(arrBuf).toString('base64');
        resolvedImageDataUrl = `data:${invoice.file_type};base64,${b64}`;
      }
    }

    // 1. AI Extraction
    const extractionResult = await extractInvoiceWithAI({
      extractedText,
      imageDataUrl: resolvedImageDataUrl,
      fileName: invoice.file_name,
    });

    const extracted = extractionResult.data;
    const usage = extractionResult.usage;

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: invoice.id,
      triggerType: 'invoice_pipeline',
      actionName: 'extract_invoice',
      inputPayload: { file_name: invoice.file_name },
      resultPayload: {
        invoice_number: extracted.invoice_number,
        line_count: extracted.line_items.length,
        unreadable_fields: extracted.unreadable_fields,
      },
      status: 'success',
      modelName: usage.model,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      durationMs: usage.durationMs,
      estimatedCostUsd: usage.estimatedCostUsd,
    });

    // 2. find_supplier() - never invent supplier records
    let matchedSupplierId = invoice.supplier_id;
    const { data: suppliers } = await supabase
      .from('suppliers')
      .select('id, name, gstin')
      .eq('restaurant_id', restaurant.id);

    if (!matchedSupplierId && (extracted.supplier_name || extracted.supplier_gstin)) {
      const targetName = (extracted.supplier_name || '').trim().toLowerCase();
      const targetGstin = (extracted.supplier_gstin || '').trim().toLowerCase();
      const found = (suppliers || []).find(
        (s) =>
          (targetGstin && s.gstin && s.gstin.trim().toLowerCase() === targetGstin) ||
          (targetName && s.name.trim().toLowerCase() === targetName) ||
          (targetName && s.name.trim().toLowerCase().includes(targetName))
      );
      if (found) matchedSupplierId = found.id;
    }

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: invoice.id,
      triggerType: 'invoice_pipeline',
      actionName: 'find_supplier',
      inputPayload: {
        extracted_supplier_name: extracted.supplier_name,
        extracted_supplier_gstin: extracted.supplier_gstin,
      },
      resultPayload: { matched_supplier_id: matchedSupplierId },
      status: matchedSupplierId ? 'success' : 'warning',
    });

    // 3. Duplicate invoice check (restaurant_id + supplier_id + invoice_number)
    if (matchedSupplierId && extracted.invoice_number) {
      const { data: dup } = await supabase
        .from('invoices')
        .select('id')
        .eq('restaurant_id', restaurant.id)
        .eq('supplier_id', matchedSupplierId)
        .eq('invoice_number', extracted.invoice_number)
        .neq('id', invoice.id)
        .maybeSingle();

      if (dup) {
        await supabase
          .from('invoices')
          .update({
            status: 'failed',
            processing_error: `Duplicate invoice detected: ${extracted.invoice_number} already exists for this supplier.`,
            raw_extraction: extracted,
            ai_model: usage.model,
            input_tokens: usage.inputTokens,
            output_tokens: usage.outputTokens,
            processing_duration_ms: usage.durationMs,
            estimated_ai_cost_usd: usage.estimatedCostUsd,
          })
          .eq('id', invoice.id);

        return NextResponse.json(
          { error: `Duplicate invoice ${extracted.invoice_number} for this supplier.` },
          { status: 409 }
        );
      }
    }

    // 4. Inventory Matching & Price/Quantity Validation
    const [invItemsRes, aliasesRes] = await Promise.all([
      supabase.from('inventory_items').select('*').eq('restaurant_id', restaurant.id),
      supabase.from('product_aliases').select('*').eq('restaurant_id', restaurant.id),
    ]);

    const inventoryItems = invItemsRes.data || [];
    const aliases = aliasesRes.data || [];
    const thresholdPct = Number(restaurant.price_change_threshold_pct ?? 10);

    // Clear any previous lines/approvals if re-running
    await supabase.from('approvals').delete().eq('invoice_id', invoice.id).eq('restaurant_id', restaurant.id);
    await supabase.from('invoice_lines').delete().eq('invoice_id', invoice.id).eq('restaurant_id', restaurant.id);

    const lineInserts = [];
    const pendingApprovalsMeta = [];
    let anyNeedsReview = false;

    extracted.line_items.forEach((line, idx) => {
      const matchResult = matchInventoryItem(line, inventoryItems, aliases, matchedSupplierId);
      const discrepancy = detectLineDiscrepancies({
        line,
        matchResult,
        thresholdPct,
      });

      if (discrepancy.needsReview) anyNeedsReview = true;

      lineInserts.push({
        restaurant_id: restaurant.id,
        invoice_id: invoice.id,
        line_index: idx,
        raw_description: line.description,
        quantity: line.quantity,
        unit: line.unit,
        unit_price: line.unit_price,
        tax_rate: line.tax_rate,
        line_total: line.line_total,
        hsn_code: line.hsn_code,
        extraction_confidence: line.confidence,
        matched_inventory_item_id: matchResult.matchedItem?.id || null,
        match_confidence: matchResult.confidence,
        match_method: matchResult.method,
        previous_unit_price: discrepancy.priceComparison.previousPrice,
        price_change_pct: discrepancy.priceComparison.priceChangePct,
        discrepancy_flags: discrepancy.flags,
        needs_review: discrepancy.needsReview,
      });

      pendingApprovalsMeta.push({
        needsReview: discrepancy.needsReview,
        reasons: discrepancy.reasons,
        matchResult,
        priceComparison: discrepancy.priceComparison,
        line,
      });
    });

    const { data: insertedLines, error: linesErr } = await supabase
      .from('invoice_lines')
      .insert(lineInserts)
      .select();

    if (linesErr) {
      throw new Error(`Failed saving invoice lines: ${linesErr.message}`);
    }

    // Create approval queue entries for flagged items (and also allow manager verification)
    const approvalInserts = [];
    (insertedLines || []).forEach((savedLine, idx) => {
      const meta = pendingApprovalsMeta[idx];
      if (meta.needsReview) {
        approvalInserts.push({
          restaurant_id: restaurant.id,
          invoice_id: invoice.id,
          invoice_line_id: savedLine.id,
          proposed_inventory_item_id: meta.matchResult.matchedItem?.id || null,
          mismatch_reason: meta.reasons.join('; ') || 'Requires manager verification',
          previous_price: meta.priceComparison.previousPrice,
          new_price: meta.line.unit_price,
          price_difference_pct: meta.priceComparison.priceChangePct,
          invoice_quantity: meta.line.quantity,
          received_quantity: meta.line.quantity,
          ai_confidence: meta.matchResult.confidence,
          status: 'pending',
        });
      }
    });

    if (approvalInserts.length > 0) {
      await supabase.from('approvals').insert(approvalInserts);
    }

    const totalCheck = validateInvoiceTotals(extracted);
    const finalStatus = anyNeedsReview || !totalCheck.consistent ? 'needs_review' : 'extracted';

    const { data: updatedInvoice } = await supabase
      .from('invoices')
      .update({
        supplier_id: matchedSupplierId,
        invoice_number: extracted.invoice_number,
        invoice_date: extracted.invoice_date,
        currency: extracted.currency || restaurant.currency || 'INR',
        subtotal: extracted.subtotal,
        tax_total: extracted.tax_total,
        grand_total: extracted.grand_total,
        status: finalStatus,
        raw_extraction: extracted,
        extracted_supplier_name: extracted.supplier_name,
        extracted_supplier_gstin: extracted.supplier_gstin,
        ai_model: usage.model,
        input_tokens: usage.inputTokens,
        output_tokens: usage.outputTokens,
        processing_duration_ms: usage.durationMs,
        estimated_ai_cost_usd: usage.estimatedCostUsd,
      })
      .eq('id', invoice.id)
      .select()
      .single();

    await recordAgentActivity(supabase, {
      restaurantId: restaurant.id,
      invoiceId: invoice.id,
      triggerType: 'invoice_pipeline',
      actionName: 'match_and_validate',
      inputPayload: { total_lines: lineInserts.length },
      resultPayload: {
        flagged_for_approval: approvalInserts.length,
        total_consistent: totalCheck.consistent,
        final_status: finalStatus,
      },
      status: approvalInserts.length > 0 ? 'warning' : 'success',
    });

    return NextResponse.json({
      invoice: updatedInvoice,
      lines: insertedLines,
      approvalsCreated: approvalInserts.length,
      totalCheck,
    });
  } catch (err) {
    if (supabase && restaurant) {
      await supabase
        .from('invoices')
        .update({
          status: 'failed',
          processing_error: err.message || 'AI extraction failed',
        })
        .eq('id', id)
        .eq('restaurant_id', restaurant.id);

      await recordAgentActivity(supabase, {
        restaurantId: restaurant.id,
        invoiceId: id,
        triggerType: 'invoice_pipeline',
        actionName: 'extract_invoice',
        status: 'failed',
        resultPayload: { error: err.message },
      });
    }

    return NextResponse.json(
      { error: err.message || 'Invoice processing failed' },
      { status: err.status || 500 }
    );
  }
}
