-- FIX 5: Scholarship announcement-only model
ALTER TABLE scholarships RENAME COLUMN student_name TO honoree_name;
ALTER TABLE scholarships ADD COLUMN IF NOT EXISTS upasabha_message TEXT;
-- Remove apply_url — scholarships are not application portals
ALTER TABLE scholarships DROP COLUMN IF EXISTS apply_url;
