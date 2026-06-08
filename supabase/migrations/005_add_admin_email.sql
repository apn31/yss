-- Add admin login columns to upasabhas.
-- admin_email  : the email used to log in as upa_admin (persists after approval).
-- admin_password: temp plain-text password stored only until state admin approves
--                 the upasabha; the approve API clears it after creating the Auth user.
ALTER TABLE upasabhas
  ADD COLUMN IF NOT EXISTS admin_email    TEXT,
  ADD COLUMN IF NOT EXISTS admin_password TEXT;
