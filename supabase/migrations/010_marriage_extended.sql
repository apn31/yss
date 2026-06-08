-- FIX 4: Extended marriage listing fields
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS time_of_birth TIME;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS place_of_birth TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS birth_nakshatra TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS partner_expectation TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS father_name TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS father_profession TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS mother_name TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS mother_illam TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS siblings JSONB DEFAULT '[]';
-- siblings format: [{ name, gender, married }]
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS jataka_url TEXT;
ALTER TABLE marriage_listings ADD COLUMN IF NOT EXISTS is_visible_to_all BOOLEAN DEFAULT false;
-- is_visible_to_all: false = only families who opted in can see; true = all approved members
