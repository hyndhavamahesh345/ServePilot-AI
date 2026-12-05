-- ServePilot AI - Phase 8: Atomic Approval, Goods Receipt & Stock Movement Transactions
-- Ensures:
-- 1. Unapproved items NEVER update inventory.
-- 2. Stock movements are created ONLY when goods receipt is verified.
-- 3. Duplicate approvals are idempotent and NEVER create duplicate stock movements.

CREATE OR REPLACE FUNCTION public.approve_invoice_line_atomic(
  p_restaurant_id UUID,
  p_approval_id UUID,
  p_approved_inventory_item_id UUID,
  p_received_quantity NUMERIC,
  p_verify_receipt BOOLEAN,
  p_review_comment TEXT,
  p_actor_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_approval approvals%ROWTYPE;
  v_line invoice_lines%ROWTYPE;
  v_receipt_id UUID;
  v_idempotency_key TEXT;
  v_existing_movement UUID;
  v_effective_qty NUMERIC;
  v_stock_updated BOOLEAN := false;
BEGIN
  -- 1. Verify caller belongs to restaurant with Manager+ role
  IF NOT public.has_restaurant_role(p_restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]) THEN
    RAISE EXCEPTION 'Unauthorized: insufficient permissions for restaurant %', p_restaurant_id;
  END IF;

  -- 2. Lock approval row
  SELECT * INTO v_approval
  FROM approvals
  WHERE id = p_approval_id AND restaurant_id = p_restaurant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approval record not found';
  END IF;

  IF v_approval.status = 'approved' THEN
    RETURN jsonb_build_object(
      'already_processed', true,
      'approval_id', v_approval.id,
      'status', v_approval.status,
      'stock_updated', false
    );
  END IF;

  IF v_approval.status = 'rejected' THEN
    RAISE EXCEPTION 'Cannot approve an already rejected item';
  END IF;

  SELECT * INTO v_line
  FROM invoice_lines
  WHERE id = v_approval.invoice_line_id AND restaurant_id = p_restaurant_id
  FOR UPDATE;

  v_effective_qty := COALESCE(p_received_quantity, v_approval.invoice_quantity, v_line.quantity, 0);

  -- 3. Update approval record
  UPDATE approvals
  SET
    status = 'approved',
    approved_inventory_item_id = COALESCE(p_approved_inventory_item_id, proposed_inventory_item_id),
    received_quantity = v_effective_qty,
    review_comment = p_review_comment,
    reviewed_by = p_actor_id,
    reviewed_at = NOW()
  WHERE id = p_approval_id;

  -- 4. Update invoice_line with confirmed match & clear needs_review
  UPDATE invoice_lines
  SET
    matched_inventory_item_id = COALESCE(p_approved_inventory_item_id, matched_inventory_item_id),
    needs_review = false
  WHERE id = v_line.id;

  -- 5. Update inventory cost if item matched & new price present
  IF COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id) IS NOT NULL AND v_line.unit_price IS NOT NULL THEN
    UPDATE inventory_items
    SET last_purchase_price = v_line.unit_price
    WHERE id = COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id)
      AND restaurant_id = p_restaurant_id;
  END IF;

  -- 6. Goods Receipt & Stock Movement ONLY when p_verify_receipt is true
  IF p_verify_receipt AND COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id) IS NOT NULL AND v_effective_qty > 0 THEN
    INSERT INTO goods_receipts (restaurant_id, invoice_id, verified_by, status, verified_at)
    VALUES (p_restaurant_id, v_approval.invoice_id, p_actor_id, 'verified', NOW())
    ON CONFLICT (restaurant_id, invoice_id)
    DO UPDATE SET
      verified_by = EXCLUDED.verified_by,
      status = 'verified',
      verified_at = NOW()
    RETURNING id INTO v_receipt_id;

    INSERT INTO receipt_lines (
      restaurant_id, goods_receipt_id, invoice_line_id, inventory_item_id,
      billed_quantity, received_quantity, unit, is_verified
    )
    VALUES (
      p_restaurant_id, v_receipt_id, v_line.id,
      COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id),
      COALESCE(v_line.quantity, 0), v_effective_qty, COALESCE(v_line.unit, 'kg'), true
    )
    ON CONFLICT (goods_receipt_id, invoice_line_id)
    DO UPDATE SET
      received_quantity = EXCLUDED.received_quantity,
      inventory_item_id = EXCLUDED.inventory_item_id,
      is_verified = true;

    v_idempotency_key := 'approval:' || p_approval_id::TEXT;

    SELECT id INTO v_existing_movement
    FROM stock_movements
    WHERE restaurant_id = p_restaurant_id AND idempotency_key = v_idempotency_key;

    IF v_existing_movement IS NULL THEN
      INSERT INTO stock_movements (
        restaurant_id, inventory_item_id, movement_type, quantity_delta,
        unit_cost, reference_type, reference_id, idempotency_key, notes, created_by
      )
      VALUES (
        p_restaurant_id,
        COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id),
        'receipt',
        v_effective_qty,
        v_line.unit_price,
        'approval',
        p_approval_id,
        v_idempotency_key,
        COALESCE(p_review_comment, 'Approved and verified goods receipt'),
        p_actor_id
      );

      UPDATE inventory_items
      SET available_quantity = available_quantity + v_effective_qty
      WHERE id = COALESCE(p_approved_inventory_item_id, v_line.matched_inventory_item_id)
        AND restaurant_id = p_restaurant_id;

      v_stock_updated := true;
    END IF;
  END IF;

  -- 7. Audit Log
  INSERT INTO audit_logs (restaurant_id, actor_id, entity_type, entity_id, action, details)
  VALUES (
    p_restaurant_id, p_actor_id, 'approval', p_approval_id,
    'approval_approved',
    jsonb_build_object(
      'invoice_id', v_approval.invoice_id,
      'invoice_line_id', v_approval.invoice_line_id,
      'received_quantity', v_effective_qty,
      'verify_receipt', p_verify_receipt,
      'stock_updated', v_stock_updated
    )
  );

  RETURN jsonb_build_object(
    'already_processed', false,
    'approval_id', p_approval_id,
    'status', 'approved',
    'stock_updated', v_stock_updated
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_invoice_line_atomic(
  p_restaurant_id UUID,
  p_approval_id UUID,
  p_review_comment TEXT,
  p_actor_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_approval approvals%ROWTYPE;
BEGIN
  IF NOT public.has_restaurant_role(p_restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]) THEN
    RAISE EXCEPTION 'Unauthorized: insufficient permissions for restaurant %', p_restaurant_id;
  END IF;

  SELECT * INTO v_approval
  FROM approvals
  WHERE id = p_approval_id AND restaurant_id = p_restaurant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approval record not found';
  END IF;

  IF v_approval.status <> 'pending' THEN
    RETURN jsonb_build_object(
      'already_processed', true,
      'approval_id', v_approval.id,
      'status', v_approval.status
    );
  END IF;

  UPDATE approvals
  SET
    status = 'rejected',
    review_comment = COALESCE(p_review_comment, 'Rejected by manager'),
    reviewed_by = p_actor_id,
    reviewed_at = NOW()
  WHERE id = p_approval_id;

  INSERT INTO audit_logs (restaurant_id, actor_id, entity_type, entity_id, action, details)
  VALUES (
    p_restaurant_id, p_actor_id, 'approval', p_approval_id,
    'approval_rejected',
    jsonb_build_object(
      'invoice_id', v_approval.invoice_id,
      'reason', COALESCE(p_review_comment, 'Rejected by manager')
    )
  );

  RETURN jsonb_build_object(
    'already_processed', false,
    'approval_id', p_approval_id,
    'status', 'rejected'
  );
END;
$$;
