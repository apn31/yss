-- FIX 7: Upasabha gallery
CREATE TABLE IF NOT EXISTS gallery_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id  UUID REFERENCES upasabhas(id),
  caption      TEXT,
  image_url    TEXT NOT NULL,
  event_name   TEXT,
  taken_at     DATE,
  uploaded_by  UUID,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- RLS for gallery_items
ALTER TABLE gallery_items ENABLE ROW LEVEL SECURITY;

-- Approved members of the same upasabha can SELECT
CREATE POLICY "members_view_gallery" ON gallery_items
  FOR SELECT
  USING (
    upasabha_id IN (
      SELECT upasabha_id FROM families
      WHERE user_id = auth.uid()::uuid AND status = 'approved'
    )
  );

-- Upa admin can INSERT and DELETE
CREATE POLICY "upa_admin_manage_gallery" ON gallery_items
  FOR ALL
  USING (
    upasabha_id IN (
      SELECT upasabha_id FROM admin_users WHERE user_id = auth.uid()::uuid AND role = 'upa_admin'
    )
  );

-- State admin can see all
CREATE POLICY "state_admin_all_gallery" ON gallery_items
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()::uuid AND role = 'state_admin' AND upasabha_id IS NULL)
  );
