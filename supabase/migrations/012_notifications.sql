-- FIX 6: Scheduled family notifications
CREATE TABLE IF NOT EXISTS notifications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id   UUID REFERENCES upasabhas(id),
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  target        TEXT DEFAULT 'all_members' CHECK (target IN ('all_members','opted_in_only')),
  channel       TEXT DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp','both')),
  scheduled_at  TIMESTAMPTZ,
  sent_at       TIMESTAMPTZ,
  status        TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','sent','failed','cancelled')),
  created_by    UUID,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- RLS for notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Upa admin can manage their upasabha's notifications
CREATE POLICY "upa_admin_manage_notifications" ON notifications
  FOR ALL
  USING (
    upasabha_id IN (
      SELECT upasabha_id FROM admin_users WHERE user_id = auth.uid()::uuid AND role = 'upa_admin'
    )
  );

-- State admin can see all
CREATE POLICY "state_admin_all_notifications" ON notifications
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()::uuid AND role = 'state_admin' AND upasabha_id IS NULL)
  );
