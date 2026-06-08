-- ============================================================================
-- Yogakshema Sabha — 003_indexes.sql
-- Performance indexes (the UNIQUE constraints in 001 already create indexes for
-- upasabhas.slug, upasabhas(name,district), admin_users.user_id,
-- members.member_id, event_rsvps(event_id,family_id) and
-- marriage_interests(from_family_id,to_listing_id)).
-- ============================================================================

create extension if not exists pg_trgm;   -- trigram index for ILIKE job matching

-- upasabhas
create index if not exists idx_upasabhas_district on upasabhas (district);
create index if not exists idx_upasabhas_status   on upasabhas (status);

-- admin_users
create index if not exists idx_admin_users_upasabha on admin_users (upasabha_id);
create index if not exists idx_admin_users_role     on admin_users (role);

-- families
create index if not exists idx_families_user      on families (user_id);
create index if not exists idx_families_upasabha  on families (upasabha_id);
create index if not exists idx_families_status    on families (status);
create index if not exists idx_families_dup_lookup on families (lower(illam_name), lower(village), lower(head_name));

-- members
create index if not exists idx_members_family    on members (family_id);
create index if not exists idx_members_upasabha  on members (upasabha_id);
create index if not exists idx_members_status    on members (status);
create index if not exists idx_members_whatsapp  on members (whatsapp_opted_in);
create index if not exists idx_members_qualification_trgm
  on members using gin (qualification gin_trgm_ops);

-- transfer_log
create index if not exists idx_transfer_family on transfer_log (family_id);
create index if not exists idx_transfer_to     on transfer_log (to_upasabha_id);
create index if not exists idx_transfer_from   on transfer_log (from_upasabha_id);
create index if not exists idx_transfer_status on transfer_log (status);

-- news
create index if not exists idx_news_upasabha  on news (upasabha_id);
create index if not exists idx_news_published on news (is_published, visibility);
create index if not exists idx_news_published_at on news (published_at desc);

-- events
create index if not exists idx_events_upasabha  on events (upasabha_id);
create index if not exists idx_events_date       on events (date);
create index if not exists idx_events_published on events (is_published, visibility);

-- event_rsvps
create index if not exists idx_rsvp_event  on event_rsvps (event_id);
create index if not exists idx_rsvp_family on event_rsvps (family_id);

-- job_listings
create index if not exists idx_jobs_upasabha  on job_listings (upasabha_id);
create index if not exists idx_jobs_published on job_listings (is_published);
create index if not exists idx_jobs_expires   on job_listings (expires_at);

-- marriage_listings
create index if not exists idx_marriage_upasabha on marriage_listings (upasabha_id);
create index if not exists idx_marriage_active   on marriage_listings (is_active);
create index if not exists idx_marriage_gender   on marriage_listings (gender);

-- marriage_interests
create index if not exists idx_interest_from    on marriage_interests (from_family_id);
create index if not exists idx_interest_listing on marriage_interests (to_listing_id);

-- scholarships
create index if not exists idx_scholarships_upasabha  on scholarships (upasabha_id);
create index if not exists idx_scholarships_published on scholarships (is_published);

-- poojari_listings
create index if not exists idx_poojari_upasabha on poojari_listings (upasabha_id);
create index if not exists idx_poojari_public   on poojari_listings (is_public, is_active);

-- payments
create index if not exists idx_payments_family   on payments (family_id);
create index if not exists idx_payments_upasabha on payments (upasabha_id);
create index if not exists idx_payments_status   on payments (status);
