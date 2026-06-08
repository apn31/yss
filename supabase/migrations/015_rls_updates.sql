-- FIX 15: marriage_opted_in column on families
ALTER TABLE families ADD COLUMN IF NOT EXISTS marriage_opted_in BOOLEAN DEFAULT false;

-- Update marriage_listings RLS: SELECT only when family marriage_opted_in = true
-- First drop old SELECT policy if it exists
DROP POLICY IF EXISTS "members_view_marriage" ON marriage_listings;

-- Recreate: only families with marriage_opted_in=true and approved status can see
CREATE POLICY "members_view_marriage" ON marriage_listings
  FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM families
      WHERE user_id = auth.uid()::uuid
        AND status = 'approved'
        AND marriage_opted_in = true
    )
  );
