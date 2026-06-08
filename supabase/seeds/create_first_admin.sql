-- ============================================================
-- First State Admin Setup
-- ============================================================
-- Run this ONCE in the Supabase SQL Editor after you have
-- manually created the state admin user in the Supabase Auth
-- dashboard (Authentication → Users → Add user).
--
-- Steps:
--   1. Go to Supabase dashboard → Authentication → Users
--   2. Click "Add user" → enter email + password → Save
--   3. Copy the UUID from the user list
--   4. Paste it below and run this script
-- ============================================================

INSERT INTO admin_users (
  user_id,
  upasabha_id,
  role,
  name,
  phone
)
VALUES (
  'PASTE-STATE-ADMIN-UUID-HERE',   -- Replace with the UUID from Auth dashboard
  NULL,                             -- NULL = state-level (not tied to any upasabha)
  'state_admin',
  'State Admin',
  '+91XXXXXXXXXX'                   -- Replace with actual phone number
);
