-- ============================================================================
-- Yogakshema Sabha — 002_rls.sql
-- Row Level Security: helper functions + policies for every table.
--
-- All auth.uid() comparisons use the ::uuid cast (auth.uid() returns text in
-- some setups). The helper functions are SECURITY DEFINER so they read the
-- admin_users / families tables WITHOUT re-triggering RLS — this prevents the
-- classic infinite-recursion error when a policy needs to look up a role.
--
-- The state admin is expected to use the service-role key (which bypasses RLS)
-- inside API routes; the is_state_admin() clauses below are an additional
-- convenience so a logged-in state admin can also read through the anon client.
-- ============================================================================

-- ── Helper functions ───────────────────────────────────────────────────────
create or replace function public.is_state_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from admin_users
    where user_id = auth.uid()::uuid
      and role = 'state_admin'
      and upasabha_id is null
  );
$$;

create or replace function public.is_upa_admin(target_upasabha uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from admin_users
    where user_id = auth.uid()::uuid
      and role = 'upa_admin'
      and upasabha_id = target_upasabha
  );
$$;

create or replace function public.current_family_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id from families
  where user_id = auth.uid()::uuid
  limit 1;
$$;

create or replace function public.is_approved_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from families
    where user_id = auth.uid()::uuid
      and status = 'approved'
  );
$$;

create or replace function public.is_approved_member_of(target_upasabha uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from families
    where user_id = auth.uid()::uuid
      and upasabha_id = target_upasabha
      and status = 'approved'
  );
$$;

-- ── Enable RLS on every table ───────────────────────────────────────────────
alter table settings            enable row level security;
alter table upasabhas           enable row level security;
alter table admin_users         enable row level security;
alter table families            enable row level security;
alter table members             enable row level security;
alter table transfer_log        enable row level security;
alter table news                enable row level security;
alter table events              enable row level security;
alter table event_rsvps         enable row level security;
alter table job_listings        enable row level security;
alter table marriage_listings   enable row level security;
alter table marriage_interests  enable row level security;
alter table scholarships        enable row level security;
alter table poojari_listings    enable row level security;
alter table payments            enable row level security;

-- ── settings ────────────────────────────────────────────────────────────────
drop policy if exists settings_select on settings;
create policy settings_select on settings
  for select using (true);
-- Writes happen via the service-role client only (no insert/update policy).

-- ── upasabhas ────────────────────────────────────────────────────────────────
drop policy if exists upasabhas_select_public on upasabhas;
create policy upasabhas_select_public on upasabhas
  for select using (
    status in ('approved','active')
    or is_upa_admin(id)
    or is_state_admin()
  );

drop policy if exists upasabhas_insert_public on upasabhas;
create policy upasabhas_insert_public on upasabhas
  for insert with check (status = 'pending');

drop policy if exists upasabhas_update_admin on upasabhas;
create policy upasabhas_update_admin on upasabhas
  for update using (is_state_admin()) with check (is_state_admin());

-- ── admin_users ──────────────────────────────────────────────────────────────
drop policy if exists admin_users_select on admin_users;
create policy admin_users_select on admin_users
  for select using (
    user_id = auth.uid()::uuid
    or is_state_admin()
  );
-- Assigning/removing admins is a service-role operation.

-- ── families ─────────────────────────────────────────────────────────────────
drop policy if exists families_insert on families;
create policy families_insert on families
  for insert with check (status = 'pending');

drop policy if exists families_select on families;
create policy families_select on families
  for select using (
    user_id = auth.uid()::uuid
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists families_update on families;
create policy families_update on families
  for update using (
    user_id = auth.uid()::uuid
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  ) with check (
    user_id = auth.uid()::uuid
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

-- ── members ──────────────────────────────────────────────────────────────────
drop policy if exists members_select on members;
create policy members_select on members
  for select using (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists members_insert on members;
create policy members_insert on members
  for insert with check (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists members_update on members;
create policy members_update on members
  for update using (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  ) with check (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

-- ── transfer_log ─────────────────────────────────────────────────────────────
drop policy if exists transfer_select on transfer_log;
create policy transfer_select on transfer_log
  for select using (
    is_upa_admin(from_upasabha_id)
    or is_upa_admin(to_upasabha_id)
    or is_state_admin()
  );

drop policy if exists transfer_insert on transfer_log;
create policy transfer_insert on transfer_log
  for insert with check (
    is_upa_admin(from_upasabha_id)
    or is_state_admin()
  );

drop policy if exists transfer_update on transfer_log;
create policy transfer_update on transfer_log
  for update using (
    is_upa_admin(to_upasabha_id)
    or is_state_admin()
  ) with check (
    is_upa_admin(to_upasabha_id)
    or is_state_admin()
  );

-- ── news ─────────────────────────────────────────────────────────────────────
drop policy if exists news_select on news;
create policy news_select on news
  for select using (
    (is_published and visibility = 'general')
    or (is_published and visibility = 'upasabha_only' and is_approved_member_of(upasabha_id))
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists news_write on news;
create policy news_write on news
  for all using (
    is_upa_admin(upasabha_id) or is_state_admin()
  ) with check (
    is_upa_admin(upasabha_id) or is_state_admin()
  );

-- ── events ───────────────────────────────────────────────────────────────────
drop policy if exists events_select on events;
create policy events_select on events
  for select using (
    (is_published and visibility = 'general')
    or (is_published and visibility = 'upasabha_only' and is_approved_member_of(upasabha_id))
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists events_write on events;
create policy events_write on events
  for all using (
    is_upa_admin(upasabha_id) or is_state_admin()
  ) with check (
    is_upa_admin(upasabha_id) or is_state_admin()
  );

-- ── event_rsvps ──────────────────────────────────────────────────────────────
drop policy if exists rsvp_select on event_rsvps;
create policy rsvp_select on event_rsvps
  for select using (
    family_id = current_family_id()
    or is_state_admin()
    or exists (
      select 1 from events e
      where e.id = event_rsvps.event_id and is_upa_admin(e.upasabha_id)
    )
  );

drop policy if exists rsvp_insert on event_rsvps;
create policy rsvp_insert on event_rsvps
  for insert with check (family_id = current_family_id());

drop policy if exists rsvp_delete on event_rsvps;
create policy rsvp_delete on event_rsvps
  for delete using (
    family_id = current_family_id() or is_state_admin()
  );

-- ── job_listings ─────────────────────────────────────────────────────────────
drop policy if exists jobs_select on job_listings;
create policy jobs_select on job_listings
  for select using (
    (is_published and is_approved_member())
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists jobs_write on job_listings;
create policy jobs_write on job_listings
  for all using (
    is_upa_admin(upasabha_id) or is_state_admin()
  ) with check (
    is_upa_admin(upasabha_id) or is_state_admin()
  );

-- ── marriage_listings ────────────────────────────────────────────────────────
drop policy if exists marriage_listings_select on marriage_listings;
create policy marriage_listings_select on marriage_listings
  for select using (
    (is_active and is_approved_member())
    or family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists marriage_listings_write on marriage_listings;
create policy marriage_listings_write on marriage_listings
  for all using (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  ) with check (
    family_id = current_family_id()
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

-- ── marriage_interests ───────────────────────────────────────────────────────
drop policy if exists marriage_interest_select on marriage_interests;
create policy marriage_interest_select on marriage_interests
  for select using (
    from_family_id = current_family_id()
    or is_state_admin()
    or exists (
      select 1 from marriage_listings l
      where l.id = marriage_interests.to_listing_id
        and l.family_id = current_family_id()
    )
  );

drop policy if exists marriage_interest_insert on marriage_interests;
create policy marriage_interest_insert on marriage_interests
  for insert with check (from_family_id = current_family_id());

drop policy if exists marriage_interest_update on marriage_interests;
create policy marriage_interest_update on marriage_interests
  for update using (
    is_state_admin()
    or exists (
      select 1 from marriage_listings l
      where l.id = marriage_interests.to_listing_id
        and l.family_id = current_family_id()
    )
  ) with check (
    is_state_admin()
    or exists (
      select 1 from marriage_listings l
      where l.id = marriage_interests.to_listing_id
        and l.family_id = current_family_id()
    )
  );

-- ── scholarships ─────────────────────────────────────────────────────────────
drop policy if exists scholarships_select on scholarships;
create policy scholarships_select on scholarships
  for select using (
    is_published
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists scholarships_write on scholarships;
create policy scholarships_write on scholarships
  for all using (
    is_upa_admin(upasabha_id) or is_state_admin()
  ) with check (
    is_upa_admin(upasabha_id) or is_state_admin()
  );

-- ── poojari_listings ─────────────────────────────────────────────────────────
drop policy if exists poojari_select on poojari_listings;
create policy poojari_select on poojari_listings
  for select using (
    (is_public and is_active)
    or (is_active and is_approved_member())
    or is_upa_admin(upasabha_id)
    or is_state_admin()
  );

drop policy if exists poojari_write on poojari_listings;
create policy poojari_write on poojari_listings
  for all using (
    is_upa_admin(upasabha_id) or is_state_admin()
  ) with check (
    is_upa_admin(upasabha_id) or is_state_admin()
  );

-- ── payments ─────────────────────────────────────────────────────────────────
drop policy if exists payments_select on payments;
create policy payments_select on payments
  for select using (
    family_id = current_family_id()
    or is_state_admin()
  );

drop policy if exists payments_insert on payments;
create policy payments_insert on payments
  for insert with check (
    family_id = current_family_id()
    or is_state_admin()
  );
