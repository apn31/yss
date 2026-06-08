-- ============================================================================
-- Yogakshema Sabha — 007_opt_ins_and_statuses.sql
-- Adds:
--   • 'rejected' status for upasabhas (distinct from 'suspended')
--   • marriage_portal_opted_in + job_board_opted_in on families
--   • job_notification_opted_in + job_search_active + daily_digest_opted_in
--     on members
--   • target_qualification + min_age + max_age on scholarships (WhatsApp match)
-- ============================================================================

-- ── 1. Upasabha: add 'rejected' status ────────────────────────────────────
ALTER TABLE upasabhas DROP CONSTRAINT IF EXISTS upasabhas_status_check;
ALTER TABLE upasabhas ADD CONSTRAINT upasabhas_status_check
  CHECK (status IN ('pending','approved','active','rejected','suspended'));

-- ── 2. Families: opt-in flags (default false = explicit consent required) ──
ALTER TABLE families
  ADD COLUMN IF NOT EXISTS marriage_portal_opted_in BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS job_board_opted_in       BOOLEAN NOT NULL DEFAULT false;

-- ── 3. Members: per-member notification preferences ────────────────────────
ALTER TABLE members
  ADD COLUMN IF NOT EXISTS job_notification_opted_in BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS job_search_active         BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS daily_digest_opted_in     BOOLEAN NOT NULL DEFAULT false;

-- ── 4. Scholarships: optional targeting for WhatsApp matching ──────────────
ALTER TABLE scholarships
  ADD COLUMN IF NOT EXISTS target_qualification TEXT,
  ADD COLUMN IF NOT EXISTS min_age              INTEGER,
  ADD COLUMN IF NOT EXISTS max_age              INTEGER;

-- ── 5. Update TypeScript-facing enum: UpasabhaStatus now includes 'rejected' ─
-- (No SQL needed — handled in types/index.ts)

-- ── 6. Settings: add daily_digest_time entry ───────────────────────────────
INSERT INTO settings (key, value) VALUES
  ('daily_digest_enabled', 'true'),
  ('daily_digest_time_utc', '02:30')   -- 8:00 AM IST = 2:30 AM UTC
ON CONFLICT (key) DO NOTHING;
