-- ServePilot AI - Dummy Seed Data (Two Isolated Tenants)
-- Restaurant A: Hyderabad Kitchen
-- Restaurant B: Mumbai Kitchen
-- All data is 100% synthetic/dummy for demonstration.

-- Fixed UUIDs for deterministic seeding
DO $$
DECLARE
  rest_hyd UUID := '11111111-1111-4111-8111-111111111111';
  rest_mum UUID := '22222222-2222-4222-8222-222222222222';

  sup_hyd_1 UUID := '11111111-aaaa-4111-8111-111111111101';
  sup_hyd_2 UUID := '11111111-aaaa-4111-8111-111111111102';
  sup_mum_1 UUID := '22222222-aaaa-4222-8222-222222222201';
  sup_mum_2 UUID := '22222222-aaaa-4222-8222-222222222202';

  inv_hyd_rice UUID := '11111111-bbbb-4111-8111-111111111101';
  inv_hyd_tom  UUID := '11111111-bbbb-4111-8111-111111111102';
  inv_hyd_oni  UUID := '11111111-bbbb-4111-8111-111111111103';
  inv_hyd_chk  UUID := '11111111-bbbb-4111-8111-111111111104';
  inv_hyd_oil  UUID := '11111111-bbbb-4111-8111-111111111105';
  inv_hyd_flr  UUID := '11111111-bbbb-4111-8111-111111111106';
  inv_hyd_chs  UUID := '11111111-bbbb-4111-8111-111111111107';
  inv_hyd_mlk  UUID := '11111111-bbbb-4111-8111-111111111108';

  inv_mum_rice UUID := '22222222-bbbb-4222-8222-222222222201';
  inv_mum_tom  UUID := '22222222-bbbb-4222-8222-222222222202';
  inv_mum_oni  UUID := '22222222-bbbb-4222-8222-222222222203';
  inv_mum_chk  UUID := '22222222-bbbb-4222-8222-222222222204';
  inv_mum_oil  UUID := '22222222-bbbb-4222-8222-222222222205';
  inv_mum_flr  UUID := '22222222-bbbb-4222-8222-222222222206';
  inv_mum_chs  UUID := '22222222-bbbb-4222-8222-222222222207';
  inv_mum_mlk  UUID := '22222222-bbbb-4222-8222-222222222208';

  invc_hyd_1 UUID := '11111111-cccc-4111-8111-111111111101';
  invc_hyd_2 UUID := '11111111-cccc-4111-8111-111111111102';
  invc_hyd_3 UUID := '11111111-cccc-4111-8111-111111111103';
  invc_hyd_4 UUID := '11111111-cccc-4111-8111-111111111104';
  invc_hyd_5 UUID := '11111111-cccc-4111-8111-111111111105';
  invc_hyd_6 UUID := '11111111-cccc-4111-8111-111111111106';
  invc_mum_1 UUID := '22222222-cccc-4222-8222-222222222201';
  invc_mum_2 UUID := '22222222-cccc-4222-8222-222222222202';
  invc_mum_3 UUID := '22222222-cccc-4222-8222-222222222203';
  invc_mum_4 UUID := '22222222-cccc-4222-8222-222222222204';

  line_hyd_1 UUID := '11111111-dddd-4111-8111-111111111101';
  line_hyd_2 UUID := '11111111-dddd-4111-8111-111111111102';
  line_hyd_3 UUID := '11111111-dddd-4111-8111-111111111103';
  line_hyd_4 UUID := '11111111-dddd-4111-8111-111111111104';
  line_hyd_5 UUID := '11111111-dddd-4111-8111-111111111105';
  line_mum_1 UUID := '22222222-dddd-4222-8222-222222222201';
  line_mum_2 UUID := '22222222-dddd-4222-8222-222222222202';

  po_hyd_1 UUID := '11111111-eeee-4111-8111-111111111101';
  po_mum_1 UUID := '22222222-eeee-4222-8222-222222222201';
BEGIN
  -- Restaurants
  INSERT INTO restaurants (id, name, slug, location, address, gstin, currency, price_change_threshold_pct, is_demo)
  VALUES
    (rest_hyd, 'Hyderabad Kitchen', 'hyderabad-kitchen', 'Banjara Hills, Hyderabad', 'Plot 42, Road No. 12, Banjara Hills, Hyderabad 500034', '36AABCH1234D1Z5', 'INR', 10.00, true),
    (rest_mum, 'Mumbai Kitchen', 'mumbai-kitchen', 'Bandra West, Mumbai', '18 Chapel Road, Bandra West, Mumbai 400050', '27AABCM5678E1Z2', 'INR', 10.00, true)
  ON CONFLICT (id) DO NOTHING;

  -- Suppliers (Dummy)
  INSERT INTO suppliers (id, restaurant_id, name, contact_name, email, phone, gstin, payment_terms)
  VALUES
    (sup_hyd_1, rest_hyd, 'Deccan Fresh Produce (Demo)', 'Ramesh Rao', 'orders@deccanfresh.demo', '+91-90000-11101', '36AABCD1111A1Z1', 'Net 15'),
    (sup_hyd_2, rest_hyd, 'Telangana Staples & Dairy (Demo)', 'Kavitha Reddy', 'billing@tgstaples.demo', '+91-90000-11102', '36AABCT2222B1Z2', 'Net 30'),
    (sup_mum_1, rest_mum, 'Konkan Agro Foods (Demo)', 'Suresh Patil', 'supply@konkanagro.demo', '+91-90000-22201', '27AABCK3333C1Z3', 'Net 15'),
    (sup_mum_2, rest_mum, 'Western Cold Chain (Demo)', 'Meera Joshi', 'accounts@westerncold.demo', '+91-90000-22202', '27AABCW4444D1Z4', 'Net 7')
  ON CONFLICT (id) DO NOTHING;

  -- Inventory Items: Hyderabad Kitchen
  INSERT INTO inventory_items (id, restaurant_id, name, normalized_name, category, unit, available_quantity, minimum_stock, target_stock, last_purchase_price, preferred_supplier_id)
  VALUES
    (inv_hyd_rice, rest_hyd, 'Basmati Rice', 'basmati rice', 'Grains', 'kg', 45.0, 20.0, 80.0, 92.00, sup_hyd_2),
    (inv_hyd_tom,  rest_hyd, 'Tomatoes', 'tomatoes', 'Produce', 'kg', 8.0, 15.0, 40.0, 25.00, sup_hyd_1),
    (inv_hyd_oni,  rest_hyd, 'Onions', 'onions', 'Produce', 'kg', 32.0, 15.0, 50.0, 28.00, sup_hyd_1),
    (inv_hyd_chk,  rest_hyd, 'Chicken Breast', 'chicken breast', 'Poultry', 'kg', 6.0, 12.0, 30.0, 240.00, sup_hyd_2),
    (inv_hyd_oil,  rest_hyd, 'Cooking Oil', 'cooking oil', 'Oils', 'ltr', 28.0, 15.0, 45.0, 138.00, sup_hyd_2),
    (inv_hyd_flr,  rest_hyd, 'All-Purpose Flour', 'all-purpose flour', 'Grains', 'kg', 12.0, 15.0, 40.0, 42.00, sup_hyd_2),
    (inv_hyd_chs,  rest_hyd, 'Mozzarella Cheese', 'mozzarella cheese', 'Dairy', 'kg', 14.0, 8.0, 20.0, 410.00, sup_hyd_2),
    (inv_hyd_mlk,  rest_hyd, 'Whole Milk', 'whole milk', 'Dairy', 'ltr', 18.0, 12.0, 35.0, 58.00, sup_hyd_2)
  ON CONFLICT (id) DO NOTHING;

  -- Inventory Items: Mumbai Kitchen
  INSERT INTO inventory_items (id, restaurant_id, name, normalized_name, category, unit, available_quantity, minimum_stock, target_stock, last_purchase_price, preferred_supplier_id)
  VALUES
    (inv_mum_rice, rest_mum, 'Kolam Rice', 'kolam rice', 'Grains', 'kg', 60.0, 25.0, 90.0, 74.00, sup_mum_1),
    (inv_mum_tom,  rest_mum, 'Tomatoes', 'tomatoes', 'Produce', 'kg', 24.0, 15.0, 45.0, 30.00, sup_mum_1),
    (inv_mum_oni,  rest_mum, 'Onions', 'onions', 'Produce', 'kg', 9.0, 18.0, 50.0, 32.00, sup_mum_1),
    (inv_mum_chk,  rest_mum, 'Chicken Thigh', 'chicken thigh', 'Poultry', 'kg', 19.0, 10.0, 30.0, 225.00, sup_mum_2),
    (inv_mum_oil,  rest_mum, 'Cooking Oil', 'cooking oil', 'Oils', 'ltr', 11.0, 15.0, 40.0, 142.00, sup_mum_1),
    (inv_mum_flr,  rest_mum, 'Wheat Flour', 'wheat flour', 'Grains', 'kg', 34.0, 15.0, 50.0, 45.00, sup_mum_1),
    (inv_mum_chs,  rest_mum, 'Cheddar Cheese', 'cheddar cheese', 'Dairy', 'kg', 6.0, 8.0, 20.0, 460.00, sup_mum_2),
    (inv_mum_mlk,  rest_mum, 'Whole Milk', 'whole milk', 'Dairy', 'ltr', 28.0, 15.0, 40.0, 62.00, sup_mum_2)
  ON CONFLICT (id) DO NOTHING;

  -- Product Aliases
  INSERT INTO product_aliases (restaurant_id, supplier_id, inventory_item_id, alias_name, normalized_alias, conversion_factor, alias_unit)
  VALUES
    (rest_hyd, sup_hyd_1, inv_hyd_tom, 'Tomato Fresh 25 KG', 'tomato fresh 25 kg', 25.0, 'bag'),
    (rest_hyd, sup_hyd_1, inv_hyd_oni, 'Red Onion Grade A', 'red onion grade a', 1.0, 'kg'),
    (rest_mum, sup_mum_1, inv_mum_tom, 'Desi Tomato Crate', 'desi tomato crate', 20.0, 'crate')
  ON CONFLICT DO NOTHING;

  -- Invoices across 6 months so dashboard expenditure charts and history are clear
  INSERT INTO invoices (id, restaurant_id, supplier_id, invoice_number, invoice_date, currency, subtotal, tax_total, grand_total, status, file_path, file_name, file_type, file_size, extracted_supplier_name, ai_model, input_tokens, output_tokens, processing_duration_ms, estimated_ai_cost_usd)
  VALUES
    (invc_hyd_1, rest_hyd, sup_hyd_1, 'DF-2026-1042', '2026-12-01', 'INR', 5620.00, 281.00, 5901.00, 'needs_review', '11111111-1111-4111-8111-111111111111/demo-df-1042.pdf', 'demo-df-1042.pdf', 'application/pdf', 142800, 'Deccan Fresh Produce (Demo)', 'gpt-4o-mini', 1120, 340, 1480, 0.000372),
    (invc_hyd_2, rest_hyd, sup_hyd_2, 'TS-2026-0881', '2026-11-26', 'INR', 12450.00, 622.50, 13072.50, 'approved', '11111111-1111-4111-8111-111111111111/demo-ts-0881.pdf', 'demo-ts-0881.pdf', 'application/pdf', 118400, 'Telangana Staples & Dairy (Demo)', 'gpt-4o-mini', 980, 290, 1310, 0.000321),
    (invc_hyd_3, rest_hyd, sup_hyd_1, 'DF-2026-0915', '2026-10-18', 'INR', 9800.00, 490.00, 10290.00, 'approved', '11111111-1111-4111-8111-111111111111/demo-df-0915.pdf', 'demo-df-0915.pdf', 'application/pdf', 110200, 'Deccan Fresh Produce (Demo)', 'gpt-4o-mini', 920, 275, 1190, 0.000303),
    (invc_hyd_4, rest_hyd, sup_hyd_2, 'TS-2026-0744', '2026-09-14', 'INR', 14200.00, 710.00, 14910.00, 'approved', '11111111-1111-4111-8111-111111111111/demo-ts-0744.pdf', 'demo-ts-0744.pdf', 'application/pdf', 126500, 'Telangana Staples & Dairy (Demo)', 'gpt-4o-mini', 1010, 305, 1260, 0.000335),
    (invc_hyd_5, rest_hyd, sup_hyd_1, 'DF-2026-0802', '2026-08-11', 'INR', 8400.00, 420.00, 8820.00, 'approved', '11111111-1111-4111-8111-111111111111/demo-df-0802.pdf', 'demo-df-0802.pdf', 'application/pdf', 104300, 'Deccan Fresh Produce (Demo)', 'gpt-4o-mini', 890, 260, 1140, 0.000290),
    (invc_hyd_6, rest_hyd, sup_hyd_2, 'TS-2026-0612', '2026-07-09', 'INR', 11200.00, 560.00, 11760.00, 'approved', '11111111-1111-4111-8111-111111111111/demo-ts-0612.pdf', 'demo-ts-0612.pdf', 'application/pdf', 115000, 'Telangana Staples & Dairy (Demo)', 'gpt-4o-mini', 940, 280, 1210, 0.000309),
    (invc_mum_1, rest_mum, sup_mum_1, 'KA-2026-3310', '2026-12-02', 'INR', 8400.00, 420.00, 8820.00, 'needs_review', '22222222-2222-4222-8222-222222222222/demo-ka-3310.pdf', 'demo-ka-3310.pdf', 'application/pdf', 135200, 'Konkan Agro Foods (Demo)', 'gpt-4o-mini', 1050, 315, 1410, 0.000347),
    (invc_mum_2, rest_mum, sup_mum_2, 'WC-2026-1190', '2026-11-19', 'INR', 15600.00, 780.00, 16380.00, 'approved', '22222222-2222-4222-8222-222222222222/demo-wc-1190.pdf', 'demo-wc-1190.pdf', 'application/pdf', 129000, 'Western Cold Chain (Demo)', 'gpt-4o-mini', 990, 295, 1280, 0.000326),
    (invc_mum_3, rest_mum, sup_mum_1, 'KA-2026-3044', '2026-10-12', 'INR', 11800.00, 590.00, 12390.00, 'approved', '22222222-2222-4222-8222-222222222222/demo-ka-3044.pdf', 'demo-ka-3044.pdf', 'application/pdf', 118900, 'Konkan Agro Foods (Demo)', 'gpt-4o-mini', 910, 270, 1170, 0.000299),
    (invc_mum_4, rest_mum, sup_mum_2, 'WC-2026-1002', '2026-09-08', 'INR', 13100.00, 655.00, 13755.00, 'approved', '22222222-2222-4222-8222-222222222222/demo-wc-1002.pdf', 'demo-wc-1002.pdf', 'application/pdf', 122100, 'Western Cold Chain (Demo)', 'gpt-4o-mini', 950, 285, 1200, 0.000314)
  ON CONFLICT (id) DO NOTHING;

  -- Invoice Lines
  INSERT INTO invoice_lines (id, restaurant_id, invoice_id, line_index, raw_description, quantity, unit, unit_price, tax_rate, line_total, extraction_confidence, matched_inventory_item_id, match_confidence, match_method, previous_unit_price, price_change_pct, discrepancy_flags, needs_review)
  VALUES
    -- Hyd Invoice 1: Price increase (+20%), Price decrease (-14.3%), Unknown product, Pack-size mismatch
    (line_hyd_1, rest_hyd, invc_hyd_1, 0, 'Fresh Tomato', 20, 'kg', 30.00, 5.0, 600.00, 0.98, inv_hyd_tom, 0.96, 'normalized', 25.00, 20.00, '["price_increase"]'::jsonb, true),
    (line_hyd_2, rest_hyd, invc_hyd_1, 1, 'Onions Red Grade A', 30, 'kg', 24.00, 5.0, 720.00, 0.97, inv_hyd_oni, 0.94, 'alias', 28.00, -14.29, '["price_decrease"]'::jsonb, true),
    (line_hyd_3, rest_hyd, invc_hyd_1, 2, 'Truffle Infused Herb Mix', 2, 'pack', 1450.00, 5.0, 2900.00, 0.91, NULL, 0.12, 'none', NULL, NULL, '["unknown_product"]'::jsonb, true),
    (line_hyd_4, rest_hyd, invc_hyd_1, 3, 'Cooking Oil 15L Tin', 10, 'tin', 140.00, 5.0, 1400.00, 0.95, inv_hyd_oil, 0.78, 'fuzzy', 138.00, 1.45, '["unit_mismatch", "pack_size_mismatch"]'::jsonb, true),
    -- Hyd Invoice 2: Clean approved match
    (line_hyd_5, rest_hyd, invc_hyd_2, 0, 'Basmati Rice Premium', 50, 'kg', 92.00, 5.0, 4600.00, 0.99, inv_hyd_rice, 0.99, 'exact', 92.00, 0.00, '[]'::jsonb, false),
    -- Mumbai Invoice 1
    (line_mum_1, rest_mum, invc_mum_1, 0, 'Kolam Rice 25kg Bag', 40, 'kg', 84.00, 5.0, 3360.00, 0.97, inv_mum_rice, 0.92, 'normalized', 74.00, 13.51, '["price_increase"]'::jsonb, true),
    (line_mum_2, rest_mum, invc_mum_1, 1, 'Imported Saffron Tin', 5, 'tin', 1008.00, 5.0, 5040.00, 0.89, NULL, 0.05, 'none', NULL, NULL, '["unknown_product"]'::jsonb, true)
  ON CONFLICT (id) DO NOTHING;

  -- Approvals
  INSERT INTO approvals (restaurant_id, invoice_id, invoice_line_id, proposed_inventory_item_id, mismatch_reason, previous_price, new_price, price_difference_pct, invoice_quantity, received_quantity, ai_confidence, status)
  VALUES
    (rest_hyd, invc_hyd_1, line_hyd_1, inv_hyd_tom, 'Price increase of +20.0% exceeds 10% threshold', 25.00, 30.00, 20.00, 20, 18, 0.96, 'pending'),
    (rest_hyd, invc_hyd_1, line_hyd_2, inv_hyd_oni, 'Price decrease of -14.3% detected', 28.00, 24.00, -14.29, 30, 30, 0.94, 'pending'),
    (rest_hyd, invc_hyd_1, line_hyd_3, NULL, 'Unknown product not found in restaurant inventory', NULL, 1450.00, NULL, 2, 2, 0.12, 'pending'),
    (rest_hyd, invc_hyd_1, line_hyd_4, inv_hyd_oil, 'Unit/pack-size mismatch (tin vs ltr)', 138.00, 140.00, 1.45, 10, 10, 0.78, 'pending'),
    (rest_mum, invc_mum_1, line_mum_1, inv_mum_rice, 'Price increase of +13.5% exceeds 10% threshold', 74.00, 84.00, 13.51, 40, 40, 0.92, 'pending'),
    (rest_mum, invc_mum_1, line_mum_2, NULL, 'Unknown product not found in restaurant inventory', NULL, 1008.00, NULL, 5, 5, 0.05, 'pending')
  ON CONFLICT DO NOTHING;

  -- Purchase Orders (Drafts)
  INSERT INTO purchase_orders (id, restaurant_id, supplier_id, po_number, status, estimated_total, notes, generated_by_agent)
  VALUES
    (po_hyd_1, rest_hyd, sup_hyd_1, 'PO-HYD-2026-001', 'draft', 6560.00, 'AI Low-Stock Agent draft for Tomatoes, Chicken Breast, and Flour', true),
    (po_mum_1, rest_mum, sup_mum_1, 'PO-MUM-2026-001', 'draft', 5430.00, 'AI Low-Stock Agent draft for Onions and Cooking Oil', true)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO purchase_order_lines (restaurant_id, purchase_order_id, inventory_item_id, quantity, unit, estimated_unit_price, estimated_line_total)
  VALUES
    (rest_hyd, po_hyd_1, inv_hyd_tom, 32, 'kg', 25.00, 800.00),
    (rest_hyd, po_hyd_1, inv_hyd_chk, 24, 'kg', 240.00, 5760.00),
    (rest_mum, po_mum_1, inv_mum_oni, 41, 'kg', 32.00, 1312.00),
    (rest_mum, po_mum_1, inv_mum_oil, 29, 'ltr', 142.00, 4118.00)
  ON CONFLICT DO NOTHING;

  -- Stock Movements (Historical)
  INSERT INTO stock_movements (restaurant_id, inventory_item_id, movement_type, quantity_delta, unit_cost, reference_type, reference_id, idempotency_key, notes)
  VALUES
    (rest_hyd, inv_hyd_rice, 'receipt', 50, 92.00, 'invoice', invc_hyd_2, 'seed-hyd-rice-1', 'Verified receipt for TS-2026-0881'),
    (rest_mum, inv_mum_rice, 'receipt', 60, 74.00, 'seed', invc_mum_1, 'seed-mum-rice-1', 'Initial stock baseline')
  ON CONFLICT DO NOTHING;

  -- Agent Activity Runs
  INSERT INTO agent_runs (restaurant_id, invoice_id, trigger_type, action_name, input_payload, result_payload, status, model_name, input_tokens, output_tokens, duration_ms, estimated_cost_usd)
  VALUES
    (rest_hyd, invc_hyd_1, 'invoice_upload', 'extract_invoice', '{"file_name": "demo-df-1042.pdf"}'::jsonb, '{"lines_extracted": 4, "confidence_avg": 0.95}'::jsonb, 'success', 'gpt-4o-mini', 1120, 340, 1480, 0.000372),
    (rest_hyd, invc_hyd_1, 'invoice_pipeline', 'detect_discrepancies', '{"invoice_number": "DF-2026-1042"}'::jsonb, '{"flagged_items": 4, "reasons": ["price_increase", "price_decrease", "unknown_product", "unit_mismatch"]}'::jsonb, 'warning', NULL, 0, 0, 42, 0),
    (rest_hyd, NULL, 'low_stock_scan', 'create_purchase_order_draft', '{"low_stock_count": 3}'::jsonb, '{"po_number": "PO-HYD-2026-001", "estimated_total": 6560}'::jsonb, 'success', NULL, 0, 0, 65, 0),
    (rest_mum, invc_mum_1, 'invoice_upload', 'extract_invoice', '{"file_name": "demo-ka-3310.pdf"}'::jsonb, '{"lines_extracted": 2, "confidence_avg": 0.93}'::jsonb, 'success', 'gpt-4o-mini', 1050, 315, 1410, 0.000347)
  ON CONFLICT DO NOTHING;
END $$;
