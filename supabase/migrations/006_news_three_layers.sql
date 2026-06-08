-- ============================================================================
-- Yogakshema Sabha — 006_news_three_layers.sql
-- Extends news + events visibility to 3 tiers:
--   'public'            = visible to anyone (no login)       [was: 'general']
--   'members_statewide' = any approved member (any upasabha) [NEW]
--   'upasabha_only'     = members of that upasabha only      [unchanged]
--
-- NOTE: Postgres auto-names inline CHECK constraints as <table>_<col>_check.
-- We drop ALL known possible names (auto-generated and named) to be safe,
-- then add a new uniquely-named constraint so there is no collision.
-- ============================================================================

-- ── 1. Drop ALL possible constraint names for news.visibility ──────────────
-- Postgres auto-name for inline CHECK on visibility column:
ALTER TABLE news DROP CONSTRAINT IF EXISTS news_visibility_check;
-- Fallback in case it was named differently by older Postgres versions:
ALTER TABLE news DROP CONSTRAINT IF EXISTS news_visibility_check1;

-- ── 2. Drop ALL possible constraint names for events.visibility ────────────
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_visibility_check;
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_visibility_check1;

-- ── 3. Rename existing data: 'general' → 'public' ──────────────────────────
-- This runs BEFORE adding the new constraint, so the UPDATE is not blocked.
UPDATE news   SET visibility = 'public' WHERE visibility = 'general';
UPDATE events SET visibility = 'public' WHERE visibility = 'general';

-- ── 4. Add new named constraints (unique names avoid any collision) ─────────
ALTER TABLE news ADD CONSTRAINT news_visibility_v2_check
  CHECK (visibility IN ('public', 'members_statewide', 'upasabha_only'));

ALTER TABLE events ADD CONSTRAINT events_visibility_v2_check
  CHECK (visibility IN ('public', 'members_statewide', 'upasabha_only'));

-- ── 5. Update RLS: news — 3-tier SELECT policy ─────────────────────────────
DROP POLICY IF EXISTS news_select ON news;
CREATE POLICY news_select ON news
  FOR SELECT USING (
    (is_published AND visibility = 'public')
    OR (is_published AND visibility = 'members_statewide' AND is_approved_member())
    OR (is_published AND visibility = 'upasabha_only'     AND is_approved_member_of(upasabha_id))
    OR is_upa_admin(upasabha_id)
    OR is_state_admin()
  );

-- ── 6. Update RLS: events — same 3-tier SELECT policy ──────────────────────
DROP POLICY IF EXISTS events_select ON events;
CREATE POLICY events_select ON events
  FOR SELECT USING (
    (is_published AND visibility = 'public')
    OR (is_published AND visibility = 'members_statewide' AND is_approved_member())
    OR (is_published AND visibility = 'upasabha_only'     AND is_approved_member_of(upasabha_id))
    OR is_upa_admin(upasabha_id)
    OR is_state_admin()
  );
