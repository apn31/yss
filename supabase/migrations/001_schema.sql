-- ============================================================================
-- Yogakshema Sabha — 001_schema.sql
-- All tables. Run in the Supabase SQL editor (or via the CLI) in order:
--   001_schema.sql -> 002_rls.sql -> 003_indexes.sql -> 004_seeds.sql
-- ============================================================================

create extension if not exists pgcrypto;   -- gen_random_uuid()

-- ── settings (global config) ───────────────────────────────────────────────
create table if not exists settings (
  key         text primary key,
  value       text,
  updated_by  uuid,
  updated_at  timestamptz default now()
);

-- ── upasabhas ───────────────────────────────────────────────────────────────
create table if not exists upasabhas (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  name_ml          text,
  district         text not null check (district in (
    'Thiruvananthapuram','Kollam','Pathanamthitta','Alappuzha',
    'Kottayam','Idukki','Ernakulam','Thrissur','Palakkad',
    'Malappuram','Kozhikode','Wayanad','Kannur','Kasaragod'
  )),
  slug             text unique not null,
  status           text default 'pending'
                   check (status in ('pending','approved','active','suspended')),
  president_name   text,
  phone            text,
  email            text,
  office_address   text,
  fee_amount       integer default 0,
  subdomain_ready  boolean default false,
  approved_at      timestamptz,
  created_at       timestamptz default now(),
  unique (name, district)
);

-- ── admin_users ───────────────────────────────────────────────────────────--
create table if not exists admin_users (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid unique,
  upasabha_id  uuid references upasabhas(id),
  role         text check (role in ('state_admin','upa_admin')),
  name         text,
  phone        text,
  assigned_by  uuid,
  assigned_at  timestamptz default now(),
  created_at   timestamptz default now()
);

-- One upa_admin per upasabha (partial unique index).
create unique index if not exists one_admin_per_upa
  on admin_users (upasabha_id)
  where role = 'upa_admin';

-- ── families ─────────────────────────────────────────────────────────────--
create table if not exists families (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid,
  upasabha_id           uuid references upasabhas(id),
  illam_name            text not null,
  head_name             text not null,
  gotra                 text not null,
  village               text not null,
  address               text not null,
  pincode               text not null,
  status                text default 'pending'
                        check (status in ('pending','approved','rejected','suspended')),
  is_duplicate_flagged  boolean default false,
  joined_at             timestamptz default now(),
  updated_at            timestamptz default now()
);

-- ── members ──────────────────────────────────────────────────────────────--
create table if not exists members (
  id              uuid primary key default gen_random_uuid(),
  family_id       uuid references families(id) on delete cascade,
  upasabha_id     uuid references upasabhas(id),
  member_id       text unique,
  name            text not null,
  name_ml         text,
  dob             date,
  gender          text check (gender in ('male','female','other')),
  phone           text,
  email           text,
  qualification   text,
  profession      text,
  is_head         boolean default false,
  photo_url       text,
  whatsapp_opted_in boolean default true,
  status          text default 'pending'
                  check (status in ('pending','approved','rejected')),
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ── transfer_log ─────────────────────────────────────────────────────────--
create table if not exists transfer_log (
  id                uuid primary key default gen_random_uuid(),
  family_id         uuid references families(id),
  from_upasabha_id  uuid references upasabhas(id),
  to_upasabha_id    uuid references upasabhas(id),
  reason            text,
  status            text default 'pending'
                    check (status in ('pending','accepted','rejected')),
  initiated_by      uuid,
  accepted_by       uuid,
  transferred_at    timestamptz,
  created_at        timestamptz default now()
);

-- ── news ─────────────────────────────────────────────────────────────────--
create table if not exists news (
  id           uuid primary key default gen_random_uuid(),
  upasabha_id  uuid references upasabhas(id),
  title        text not null,
  title_ml     text,
  body         text not null,
  body_ml      text,
  image_url    text,
  visibility   text default 'upasabha_only'
               check (visibility in ('general','upasabha_only')),
  is_published boolean default false,
  published_at timestamptz,
  created_by   uuid,
  created_at   timestamptz default now()
);

-- ── events ───────────────────────────────────────────────────────────────--
create table if not exists events (
  id             uuid primary key default gen_random_uuid(),
  upasabha_id    uuid references upasabhas(id),
  title          text not null,
  title_ml       text,
  description    text,
  date           date not null,
  time           time,
  venue          text,
  visibility     text default 'upasabha_only'
                 check (visibility in ('general','upasabha_only')),
  requires_rsvp  boolean default false,
  max_attendees  integer,
  image_url      text,
  is_published   boolean default false,
  created_by     uuid,
  created_at     timestamptz default now()
);

-- ── event_rsvps ──────────────────────────────────────────────────────────--
create table if not exists event_rsvps (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid references events(id) on delete cascade,
  family_id  uuid references families(id) on delete cascade,
  created_at timestamptz default now(),
  unique (event_id, family_id)
);

-- ── job_listings ─────────────────────────────────────────────────────────--
create table if not exists job_listings (
  id                uuid primary key default gen_random_uuid(),
  upasabha_id       uuid references upasabhas(id),
  title             text not null,
  company           text,
  location          text,
  qualification_req text,
  description       text,
  contact           text,
  is_published      boolean default false,
  expires_at        date,
  created_by        uuid,
  created_at        timestamptz default now()
);

-- ── marriage_listings ────────────────────────────────────────────────────--
create table if not exists marriage_listings (
  id                uuid primary key default gen_random_uuid(),
  family_id         uuid references families(id),
  upasabha_id       uuid references upasabhas(id),
  gender            text check (gender in ('male','female')),
  dob               date,
  gotra             text,
  qualification     text,
  profession        text,
  about             text,
  photo_url         text,
  is_active         boolean default true,
  self_post_allowed boolean default false,
  created_at        timestamptz default now()
);

-- ── marriage_interests ───────────────────────────────────────────────────--
create table if not exists marriage_interests (
  id             uuid primary key default gen_random_uuid(),
  from_family_id uuid references families(id),
  to_listing_id  uuid references marriage_listings(id),
  status         text default 'pending'
                 check (status in ('pending','mutual','declined')),
  created_at     timestamptz default now(),
  unique (from_family_id, to_listing_id)
);

-- ── scholarships ─────────────────────────────────────────────────────────--
create table if not exists scholarships (
  id           uuid primary key default gen_random_uuid(),
  upasabha_id  uuid references upasabhas(id),
  student_name text not null,
  achievement  text not null,
  course       text,
  institution  text,
  photo_url    text,
  apply_url    text,
  is_published boolean default true,
  published_at timestamptz default now(),
  created_by   uuid,
  created_at   timestamptz default now()
);

-- ── poojari_listings ─────────────────────────────────────────────────────--
create table if not exists poojari_listings (
  id             uuid primary key default gen_random_uuid(),
  upasabha_id    uuid references upasabhas(id),
  name           text not null,
  specialisation text,
  service_type   text check (service_type in ('temple','home','both')),
  phone          text,
  availability   text,
  is_public      boolean default false,
  is_active      boolean default true,
  created_by     uuid,
  created_at     timestamptz default now()
);

-- ── payments ─────────────────────────────────────────────────────────────--
create table if not exists payments (
  id                  uuid primary key default gen_random_uuid(),
  family_id           uuid references families(id),
  upasabha_id         uuid references upasabhas(id),
  razorpay_order_id   text,
  razorpay_payment_id text,
  amount              integer not null,
  currency            text default 'INR',
  status              text default 'created'
                      check (status in ('created','paid','failed')),
  description         text,
  year                integer,
  created_at          timestamptz default now()
);
