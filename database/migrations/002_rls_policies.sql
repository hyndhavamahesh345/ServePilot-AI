-- ServePilot AI - Phase 3: Multi-Tenant Row-Level Security & Storage Policies

-- Security Definer Helper: check if current authenticated user belongs to restaurant_id
CREATE OR REPLACE FUNCTION public.is_restaurant_member(target_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    WHERE rm.restaurant_id = target_restaurant_id
      AND rm.user_id = auth.uid()
  );
$$;

-- Security Definer Helper: check if current authenticated user has one of the allowed roles
CREATE OR REPLACE FUNCTION public.has_restaurant_role(target_restaurant_id UUID, allowed_roles membership_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    WHERE rm.restaurant_id = target_restaurant_id
      AND rm.user_id = auth.uid()
      AND rm.role = ANY(allowed_roles)
  );
$$;

-- Enable RLS on ALL 16 tables
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipt_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. restaurants
CREATE POLICY "Members can view their restaurants"
  ON restaurants FOR SELECT
  USING (public.is_restaurant_member(id));

CREATE POLICY "Owners and Admins can update their restaurant"
  ON restaurants FOR UPDATE
  USING (public.has_restaurant_role(id, ARRAY['Owner', 'Admin']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 2. profiles
CREATE POLICY "Users can view own profile and co-members"
  ON profiles FOR SELECT
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM restaurant_members rm1
      JOIN restaurant_members rm2 ON rm1.restaurant_id = rm2.restaurant_id
      WHERE rm1.user_id = auth.uid() AND rm2.user_id = profiles.id
    )
  );

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- 3. restaurant_members
CREATE POLICY "Members can view restaurant roster"
  ON restaurant_members FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));

CREATE POLICY "Owners and Admins can manage members"
  ON restaurant_members FOR ALL
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- Macro-style explicit policies for restaurant-owned tables:
-- SELECT: any member (Owner, Admin, Manager, Viewer)
-- INSERT/UPDATE: Owner, Admin, Manager
-- DELETE: Owner, Admin

-- 4. suppliers
CREATE POLICY "suppliers_select" ON suppliers FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "suppliers_insert" ON suppliers FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "suppliers_update" ON suppliers FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "suppliers_delete" ON suppliers FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 5. inventory_items
CREATE POLICY "inventory_items_select" ON inventory_items FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "inventory_items_insert" ON inventory_items FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "inventory_items_update" ON inventory_items FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "inventory_items_delete" ON inventory_items FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 6. product_aliases
CREATE POLICY "product_aliases_select" ON product_aliases FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "product_aliases_insert" ON product_aliases FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "product_aliases_update" ON product_aliases FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "product_aliases_delete" ON product_aliases FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 7. invoices
CREATE POLICY "invoices_select" ON invoices FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "invoices_insert" ON invoices FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "invoices_update" ON invoices FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "invoices_delete" ON invoices FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 8. invoice_lines
CREATE POLICY "invoice_lines_select" ON invoice_lines FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "invoice_lines_insert" ON invoice_lines FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "invoice_lines_update" ON invoice_lines FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "invoice_lines_delete" ON invoice_lines FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 9. goods_receipts
CREATE POLICY "goods_receipts_select" ON goods_receipts FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "goods_receipts_insert" ON goods_receipts FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "goods_receipts_update" ON goods_receipts FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));

-- 10. receipt_lines
CREATE POLICY "receipt_lines_select" ON receipt_lines FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "receipt_lines_insert" ON receipt_lines FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "receipt_lines_update" ON receipt_lines FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));

-- 11. stock_movements (append-only for members with Manager+ role)
CREATE POLICY "stock_movements_select" ON stock_movements FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "stock_movements_insert" ON stock_movements FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));

-- 12. approvals
CREATE POLICY "approvals_select" ON approvals FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "approvals_insert" ON approvals FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "approvals_update" ON approvals FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));

-- 13. purchase_orders
CREATE POLICY "purchase_orders_select" ON purchase_orders FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "purchase_orders_insert" ON purchase_orders FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "purchase_orders_update" ON purchase_orders FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "purchase_orders_delete" ON purchase_orders FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 14. purchase_order_lines
CREATE POLICY "purchase_order_lines_select" ON purchase_order_lines FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "purchase_order_lines_insert" ON purchase_order_lines FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "purchase_order_lines_update" ON purchase_order_lines FOR UPDATE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));
CREATE POLICY "purchase_order_lines_delete" ON purchase_order_lines FOR DELETE
  USING (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin']::membership_role[]));

-- 15. agent_runs
CREATE POLICY "agent_runs_select" ON agent_runs FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "agent_runs_insert" ON agent_runs FOR INSERT
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['Owner', 'Admin', 'Manager']::membership_role[]));

-- 16. audit_logs
CREATE POLICY "audit_logs_select" ON audit_logs FOR SELECT
  USING (public.is_restaurant_member(restaurant_id));
CREATE POLICY "audit_logs_insert" ON audit_logs FOR INSERT
  WITH CHECK (public.is_restaurant_member(restaurant_id));

-- Private Storage Bucket for Invoices
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: files must live under `<restaurant_id>/<filename>`
CREATE POLICY "Restaurant members can read own invoice files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'invoices'
    AND (storage.foldername(name))[1] IS NOT NULL
    AND public.is_restaurant_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Managers+ can upload own restaurant invoice files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'invoices'
    AND (storage.foldername(name))[1] IS NOT NULL
    AND public.has_restaurant_role(((storage.foldername(name))[1])::uuid, ARRAY['Owner', 'Admin', 'Manager']::membership_role[])
  );

CREATE POLICY "Admins+ can delete own restaurant invoice files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'invoices'
    AND (storage.foldername(name))[1] IS NOT NULL
    AND public.has_restaurant_role(((storage.foldername(name))[1])::uuid, ARRAY['Owner', 'Admin']::membership_role[])
  );
