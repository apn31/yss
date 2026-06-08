-- FIX 14: RSVP enhancements
ALTER TABLE event_rsvps ADD COLUMN IF NOT EXISTS attendee_count INTEGER DEFAULT 1;
ALTER TABLE event_rsvps ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected'));
ALTER TABLE event_rsvps ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false;
