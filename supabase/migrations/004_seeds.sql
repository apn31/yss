-- ============================================================================
-- Yogakshema Sabha — 004_seeds.sql
-- Seed data for the settings table. Idempotent (safe to re-run).
--
-- The 14 Kerala districts are enforced by the CHECK constraint on
-- upasabhas.district (see 001_schema.sql), so they need no seed table.
-- ============================================================================

insert into settings (key, value, updated_by, updated_at) values
  ('ml_enabled',       'false',             null, now()),
  ('maintenance_mode', 'false',             null, now()),
  ('platform_name',    'Yogakshema Sabha',  null, now())
on conflict (key) do nothing;
