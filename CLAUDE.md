# Yogakshema Sabha Platform — Claude Code Master Prompt

## OVERVIEW

You are building **Yogakshema Sabha** — a full-stack community platform for a statewide
Kerala Namboodiri brahmin association. The platform serves the entire state of Kerala
across 14 districts. Build this as a production-grade Next.js 15 application with
Supabase as the backend.

---

## TECH STACK — USE EXACTLY THESE

- **Framework**: Next.js 15 (App Router, TypeScript strict mode)
- **Styling**: Tailwind CSS with a custom `sabha-*` warm amber colour palette
- **Database + Auth + Storage**: Supabase (PostgreSQL, Row Level Security, OTP Auth)
- **Payments**: Razorpay (built but inactive — fee_amount defaults to 0)
- **Email**: Resend.com
- **WhatsApp notifications**: Twilio WhatsApp Business API
- **Deployment target**: Vercel
- **Domain**: TBD — decided after authorities approve
- **Package manager**: npm

---

## ARCHITECTURE — THREE TIERS

### Tier 1 — State portal (`/`)
Public website for the whole sabha. Aggregates content from all upasabhas.

### Tier 2 — Upasabha portals (`/upasabha/[slug]`)
Each upasabha gets its own public page + private admin panel at
`/upasabha/[slug]/admin/*`. URL uses subpaths now. A `slug` field
and `subdomain_ready` boolean in the DB make subdomain migration
(`tirur.YOURDOMAIN` — decided later) a routing-only change later.

### Tier 3 — Member panel (`/member/*`)
One login per family (head of family's mobile number via OTP).
All family members share the same account/dashboard.

---

## USER ROLES — FOUR TYPES

| Role | Route prefix | How identified |
|---|---|---|
| State admin | `/admin/*` | `admin_users.role = 'state_admin'` and `upasabha_id IS NULL` |
| Upasabha admin | `/upasabha/[slug]/admin/*` | `admin_users.role = 'upa_admin'` and `upasabha_id` matches |
| Member | `/member/*` | `families.user_id = auth.uid()` |
| Public visitor | `/`, `/upasabha/[slug]` | Not authenticated |

---

## DATABASE SCHEMA — BUILD ALL THESE TABLES

### `settings` (global config)
```sql
CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       TEXT,
  updated_by  UUID,
  updated_at  TIMESTAMPTZ DEFAULT now()
);
-- Seeds:
INSERT INTO settings VALUES
  ('ml_enabled', 'false', null, now()),
  ('maintenance_mode', 'false', null, now()),
  ('platform_name', 'Yogakshema Sabha', null, now());
```

### `upasabhas`
```sql
CREATE TABLE upasabhas (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  name_ml          TEXT,
  district         TEXT NOT NULL CHECK (district IN (
    'Thiruvananthapuram','Kollam','Pathanamthitta','Alappuzha',
    'Kottayam','Idukki','Ernakulam','Thrissur','Palakkad',
    'Malappuram','Kozhikode','Wayanad','Kannur','Kasaragod'
  )),
  slug             TEXT UNIQUE NOT NULL,
  status           TEXT DEFAULT 'pending'
                   CHECK (status IN ('pending','approved','active','suspended')),
  president_name   TEXT,
  phone            TEXT,
  email            TEXT,
  office_address   TEXT,
  fee_amount       INTEGER DEFAULT 0,
  subdomain_ready  BOOLEAN DEFAULT false,
  approved_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE (name, district)
);
```

### `admin_users`
```sql
CREATE TABLE admin_users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID UNIQUE,
  upasabha_id  UUID REFERENCES upasabhas(id),
  role         TEXT CHECK (role IN ('state_admin','upa_admin')),
  name         TEXT,
  phone        TEXT,
  assigned_by  UUID,
  assigned_at  TIMESTAMPTZ DEFAULT now(),
  created_at   TIMESTAMPTZ DEFAULT now()
);
-- Partial unique: one upa_admin per upasabha
CREATE UNIQUE INDEX one_admin_per_upa
  ON admin_users (upasabha_id)
  WHERE role = 'upa_admin';
```

### `families`
```sql
CREATE TABLE families (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID,
  upasabha_id           UUID REFERENCES upasabhas(id),
  illam_name            TEXT NOT NULL,
  head_name             TEXT NOT NULL,
  gotra                 TEXT NOT NULL,
  village               TEXT NOT NULL,
  address               TEXT NOT NULL,
  pincode               TEXT NOT NULL,
  status                TEXT DEFAULT 'pending'
                        CHECK (status IN ('pending','approved','rejected','suspended')),
  is_duplicate_flagged  BOOLEAN DEFAULT false,
  joined_at             TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);
-- Soft duplicate check (flag, don't block):
-- Flag when (illam_name + village + head_name) matches existing approved family
```

### `members`
```sql
CREATE TABLE members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id       UUID REFERENCES families(id) ON DELETE CASCADE,
  upasabha_id     UUID REFERENCES upasabhas(id),
  member_id       TEXT UNIQUE,
  name            TEXT NOT NULL,
  name_ml         TEXT,
  dob             DATE,
  gender          TEXT CHECK (gender IN ('male','female','other')),
  phone           TEXT,
  email           TEXT,
  qualification   TEXT,
  profession      TEXT,
  is_head         BOOLEAN DEFAULT false,
  photo_url       TEXT,
  whatsapp_opted_in BOOLEAN DEFAULT true,
  status          TEXT DEFAULT 'pending'
                  CHECK (status IN ('pending','approved','rejected')),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);
```

### `transfer_log`
```sql
CREATE TABLE transfer_log (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id         UUID REFERENCES families(id),
  from_upasabha_id  UUID REFERENCES upasabhas(id),
  to_upasabha_id    UUID REFERENCES upasabhas(id),
  reason            TEXT,
  status            TEXT DEFAULT 'pending'
                    CHECK (status IN ('pending','accepted','rejected')),
  initiated_by      UUID,
  accepted_by       UUID,
  transferred_at    TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now()
);
```

### `news`
```sql
CREATE TABLE news (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id  UUID REFERENCES upasabhas(id),
  title        TEXT NOT NULL,
  title_ml     TEXT,
  body         TEXT NOT NULL,
  body_ml      TEXT,
  image_url    TEXT,
  visibility   TEXT DEFAULT 'upasabha_only'
               CHECK (visibility IN ('general','upasabha_only')),
  is_published BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ,
  created_by   UUID,
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

### `events`
```sql
CREATE TABLE events (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id    UUID REFERENCES upasabhas(id),
  title          TEXT NOT NULL,
  title_ml       TEXT,
  description    TEXT,
  date           DATE NOT NULL,
  time           TIME,
  venue          TEXT,
  visibility     TEXT DEFAULT 'upasabha_only'
                 CHECK (visibility IN ('general','upasabha_only')),
  requires_rsvp  BOOLEAN DEFAULT false,
  max_attendees  INTEGER,
  image_url      TEXT,
  is_published   BOOLEAN DEFAULT false,
  created_by     UUID,
  created_at     TIMESTAMPTZ DEFAULT now()
);
```

### `event_rsvps`
```sql
CREATE TABLE event_rsvps (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id   UUID REFERENCES events(id) ON DELETE CASCADE,
  family_id  UUID REFERENCES families(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (event_id, family_id)
);
```

### `job_listings`
```sql
CREATE TABLE job_listings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id       UUID REFERENCES upasabhas(id),
  title             TEXT NOT NULL,
  company           TEXT,
  location          TEXT,
  qualification_req TEXT,
  description       TEXT,
  contact           TEXT,
  is_published      BOOLEAN DEFAULT false,
  expires_at        DATE,
  created_by        UUID,
  created_at        TIMESTAMPTZ DEFAULT now()
);
```

### `marriage_listings`
```sql
CREATE TABLE marriage_listings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id         UUID REFERENCES families(id),
  upasabha_id       UUID REFERENCES upasabhas(id),
  gender            TEXT CHECK (gender IN ('male','female')),
  dob               DATE,
  gotra             TEXT,
  qualification     TEXT,
  profession        TEXT,
  about             TEXT,
  photo_url         TEXT,
  is_active         BOOLEAN DEFAULT true,
  self_post_allowed BOOLEAN DEFAULT false,
  created_at        TIMESTAMPTZ DEFAULT now()
);
```

### `marriage_interests`
```sql
CREATE TABLE marriage_interests (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_family_id UUID REFERENCES families(id),
  to_listing_id  UUID REFERENCES marriage_listings(id),
  status         TEXT DEFAULT 'pending'
                 CHECK (status IN ('pending','mutual','declined')),
  created_at     TIMESTAMPTZ DEFAULT now(),
  UNIQUE (from_family_id, to_listing_id)
);
-- Contact details visible only when status = 'mutual'
```

### `scholarships`
```sql
CREATE TABLE scholarships (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id  UUID REFERENCES upasabhas(id),
  student_name TEXT NOT NULL,
  achievement  TEXT NOT NULL,
  course       TEXT,
  institution  TEXT,
  photo_url    TEXT,
  apply_url    TEXT,
  is_published BOOLEAN DEFAULT true,
  published_at TIMESTAMPTZ DEFAULT now(),
  created_by   UUID,
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

### `poojari_listings`
```sql
CREATE TABLE poojari_listings (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upasabha_id    UUID REFERENCES upasabhas(id),
  name           TEXT NOT NULL,
  specialisation TEXT,
  service_type   TEXT CHECK (service_type IN ('temple','home','both')),
  phone          TEXT,
  availability   TEXT,
  is_public      BOOLEAN DEFAULT false,
  is_active      BOOLEAN DEFAULT true,
  created_by     UUID,
  created_at     TIMESTAMPTZ DEFAULT now()
);
```

### `payments`
```sql
CREATE TABLE payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id           UUID REFERENCES families(id),
  upasabha_id         UUID REFERENCES upasabhas(id),
  razorpay_order_id   TEXT,
  razorpay_payment_id TEXT,
  amount              INTEGER NOT NULL,
  currency            TEXT DEFAULT 'INR',
  status              TEXT DEFAULT 'created'
                      CHECK (status IN ('created','paid','failed')),
  description         TEXT,
  year                INTEGER,
  created_at          TIMESTAMPTZ DEFAULT now()
);
```

---

## ROW LEVEL SECURITY — ENABLE ON ALL TABLES

Key RLS rules (write the full SQL for all):

- `upasabhas`: public can SELECT approved ones. Anyone can INSERT (register). Only state_admin can UPDATE status.
- `families`: public can INSERT. Family's own user_id can SELECT/UPDATE their row. Upasabha admin can SELECT/UPDATE families where upasabha_id matches.
- `members`: same scoping as families.
- `news` / `events`: published + general = public SELECT. Published + upasabha_only = approved members of that upasabha only.
- `job_listings`: published = any logged-in approved member can SELECT.
- `marriage_listings`: active = any logged-in approved member (any upasabha) can SELECT.
- `marriage_interests`: from_family can SELECT own rows. Contact fields only readable when status = 'mutual'.
- `poojari_listings`: is_public=true = public SELECT. is_public=false = logged-in members only.
- `payments`: family's own user_id only.
- All tables: state_admin bypass (use service role in API routes).

---

## PROJECT FOLDER STRUCTURE — BUILD EXACTLY THIS

```
src/
  app/
    layout.tsx                        ← Root layout, metadata, fonts
    page.tsx                          ← State home page
    globals.css                       ← Tailwind base + custom classes
    (public)/
      about/page.tsx
      news/page.tsx                   ← Aggregated from all upasabhas
      events/page.tsx                 ← Aggregated from all upasabhas
      jobs/page.tsx                   ← Aggregated from all upasabhas
      upasabhas/page.tsx              ← Directory of all 14 districts
      register-upasabha/page.tsx      ← Upasabha registration form
    (auth)/
      login/page.tsx                  ← OTP login (phone → OTP → session)
    upasabha/
      [slug]/
        page.tsx                      ← Upasabha public page
        admin/
          layout.tsx                  ← Auth guard: upa_admin role check
          dashboard/page.tsx
          members/page.tsx
          members/[id]/page.tsx
          members/register/page.tsx
          news/page.tsx
          news/new/page.tsx
          events/page.tsx
          events/new/page.tsx
          jobs/page.tsx
          jobs/new/page.tsx
          services/
            marriage/page.tsx
            marriage/new/page.tsx
            scholarships/page.tsx
            scholarships/new/page.tsx
            poojari/page.tsx
            poojari/new/page.tsx
          transfers/page.tsx
    member/
      layout.tsx                      ← Auth guard: family login check
      dashboard/page.tsx
      profile/page.tsx
      family/page.tsx
      notices/page.tsx
      events/page.tsx
      jobs/page.tsx
      marriage/page.tsx
      poojari/page.tsx
    admin/
      layout.tsx                      ← Auth guard: state_admin check
      dashboard/page.tsx
      upasabhas/page.tsx
      upasabhas/[id]/page.tsx
      members/page.tsx
      content/page.tsx
      settings/page.tsx
  api/
    auth/
      request-otp/route.ts
      verify-otp/route.ts
    upasabha/
      register/route.ts
      approve/route.ts
      [slug]/route.ts
    member/
      register/route.ts
      approve/route.ts
      transfer/route.ts
    jobs/
      publish/route.ts               ← Triggers WhatsApp on publish
    payments/
      create-order/route.ts
      verify/route.ts
    state/
      feed/route.ts                  ← Aggregated news+events+jobs
    whatsapp/
      send/route.ts                  ← Server-only, never called from client
  components/
    layout/
      StateNavbar.tsx
      StateFooter.tsx
      MemberSidebar.tsx
      AdminSidebar.tsx
      UpaAdminSidebar.tsx
    ui/
      Button.tsx
      Input.tsx
      Select.tsx
      Badge.tsx
      Card.tsx
      Modal.tsx
      Toast.tsx
      Avatar.tsx
      MembershipCard.tsx             ← Digital card with QR code
    forms/
      FamilyRegistrationForm.tsx     ← 4-step form
      UpaRegistrationForm.tsx
      LoginForm.tsx
      NewsForm.tsx
      EventForm.tsx
      JobForm.tsx
    member/
      FamilyProfile.tsx
      FamilyMembers.tsx
    admin/
      PendingApprovals.tsx
      TransferRequest.tsx
  lib/
    supabase.ts                      ← Browser + server clients (@supabase/ssr)
    supabase-admin.ts                ← Service role client (server only)
    utils.ts
    validations.ts                   ← All Zod schemas
    whatsapp.ts                      ← Twilio WhatsApp helper
    razorpay.ts
    member-id.ts                     ← Generate YKS-DISTRICT-YEAR-XXXX
  types/
    index.ts                         ← All TypeScript interfaces
  hooks/
    useAuth.ts
    useMember.ts
    useUpasabha.ts
  middleware.ts                      ← Route protection for /admin /member /upasabha/*/admin
supabase/
  migrations/
    001_schema.sql
    002_rls.sql
    003_indexes.sql
    004_seeds.sql                    ← Settings table seeds + 14 districts enum
```

---

## KEY IMPLEMENTATION DETAILS

### Auth flow (OTP)
```typescript
// Login: phone → Supabase OTP → session cookie
// After login, check admin_users table for role
// If found in admin_users → redirect to /admin or /upasabha/[slug]/admin
// If found in families → redirect to /member/dashboard
// Middleware in middleware.ts enforces all route guards
```

### Member ID format
```
YKS-[DISTRICT_CODE_3_CHARS]-[YEAR]-[SEQUENCE_4_DIGITS]
Example: YKS-MLP-2024-0042
District codes: TVM, KLM, PTA, ALP, KTM, IDK, EKM, TSR, PKD, MLP, KZD, WYD, KNR, KSD
```

### WhatsApp job matching (server-side only)
```typescript
// On job publish (POST /api/jobs/publish):
// 1. Set is_published = true
// 2. Query: SELECT members WHERE qualification ILIKE '%' + job.qualification_req + '%'
//           AND upasabha_id IN (SELECT id FROM upasabhas WHERE status = 'active')
//           AND whatsapp_opted_in = true
// 3. For each match: send WhatsApp via Twilio
// 4. Job appears in /api/state/feed automatically
```

### Duplicate family detection
```typescript
// On family registration:
// Check if (illam_name ILIKE x AND village ILIKE y AND head_name ILIKE z)
// already exists in families WHERE status = 'approved'
// If yes: set is_duplicate_flagged = true on new record
// Upasabha admin sees a yellow flag badge on pending applications
// Admin decides — do NOT auto-reject
```

### State aggregation feed
```typescript
// GET /api/state/feed returns:
// news WHERE visibility='general' AND is_published=true ORDER BY published_at DESC LIMIT 20
// events WHERE visibility='general' AND is_published=true AND date >= today ORDER BY date ASC
// job_listings WHERE is_published=true AND (expires_at IS NULL OR expires_at >= today) LIMIT 20
```

### Family transfer flow
```typescript
// Step 1: Current upa admin POST /api/member/transfer { family_id, to_upasabha_id, reason }
//         Creates transfer_log row with status='pending'
// Step 2: New upa admin sees pending transfer in /upasabha/[slug]/admin/transfers
//         Accepts → transfer_log.status='accepted', families.upasabha_id updated
//         Rejects → transfer_log.status='rejected', family stays
// Step 3: WhatsApp sent to family head confirming transfer
```

### Razorpay (inactive until fee_amount > 0)
```typescript
// In create-order route:
const upa = await getUpasabha(upasabha_id)
if (upa.fee_amount === 0) return { skip: true } // no payment needed
// Otherwise: create Razorpay order normally
```

---

## TAILWIND COLOUR PALETTE — USE EXACTLY THESE

```typescript
// tailwind.config.ts
sabha: {
  50:  '#fef9f0',
  100: '#fef2e5',
  200: '#fde0b8',
  300: '#fbca86',
  400: '#f8a94a',
  500: '#e88a1a',
  600: '#c46e0d',
  700: '#9e5509',
  800: '#7a400a',
  900: '#5c300a',
}
```

---

## ENVIRONMENT VARIABLES NEEDED

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
NEXT_PUBLIC_RAZORPAY_KEY_ID=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
RESEND_API_KEY=
FROM_EMAIL=noreply@example.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## BUILD ORDER — FOLLOW THIS SEQUENCE

**Phase 1 (build first):**
1. `supabase/migrations/` — all SQL files
2. `src/types/index.ts` — all TypeScript interfaces
3. `src/lib/` — supabase.ts, utils.ts, validations.ts
4. `tailwind.config.ts`, `globals.css`
5. Root layout, StateNavbar, StateFooter
6. `middleware.ts` — route protection
7. State home page (`/`) with hero, stats, vibhagam sections
8. `/register-upasabha` — upasabha registration form
9. `/upasabha/[slug]` — dynamic public page
10. `/admin/` — state admin panel (upasabha approval)
11. `/(auth)/login` — OTP login flow

**Phase 2 (members):**
12. Family registration form (4 steps)
13. `/upasabha/[slug]/admin/` — upasabha admin panel
14. `/member/dashboard` — family dashboard with membership card
15. Transfer flow

**Phase 3 (content + jobs):**
16. News, events, jobs modules
17. State aggregation feed
18. WhatsApp job matching

**Phase 4 (services):**
19. Marriage portal
20. Poojari directory
21. Scholarships
22. Payments (inactive)

---

## IMPORTANT CONSTRAINTS

- **Never use `localStorage` or `sessionStorage`** — use React state or server state
- **Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser** — only use in API routes
- **WhatsApp API calls only in `/api/whatsapp/send`** — never from client components
- **All `auth.uid()` comparisons in RLS must use `::uuid` cast** to avoid type errors
- **No third-party CMS** — all content managed through the built-in admin panels
- **Malayalam columns** (`title_ml`, `name_ml`, `body_ml`) exist in schema but UI only shows them when `settings.ml_enabled = 'true'`
- **Razorpay flow only activates** when `upasabhas.fee_amount > 0`
- Every form must have **Zod validation** on both client and server
- Use **`@supabase/ssr`** package — NOT the deprecated `@supabase/auth-helpers-nextjs`

---

## DELIVERABLE

A fully working Next.js 15 project that can be:
1. `npm install` → `npm run dev` with no errors
2. Connected to a Supabase project by filling `.env.local`
3. SQL migrations run in Supabase SQL editor with no errors
4. Deployed to Vercel — domain TBD after authority approval

Start with Phase 1. Build each file completely — no placeholder `// TODO` comments.
Every page must render without crashing even without data (handle empty states).
Read CLAUDE.md fully before doing anything.

You are building the Yogakshema Sabha platform from scratch. This is a production-grade
Next.js 15 application for a statewide Kerala brahmin community association.
Follow the CLAUDE.md exactly — do not skip sections, do not simplify, do not use placeholders.

Start Phase 1 now. Build in this exact order:

1. Run `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"` to scaffold the project.

2. Install all dependencies:
   `npm install @supabase/ssr @supabase/supabase-js @hookform/resolvers react-hook-form zod clsx tailwind-merge lucide-react react-hot-toast date-fns razorpay twilio resend`

3. Create `.env.local.example` with all environment variables from CLAUDE.md.

4. Create `tailwind.config.ts` with the exact `sabha-*` colour palette from CLAUDE.md.

5. Create `src/globals.css` with Tailwind base and all custom component classes
   (btn-primary, btn-secondary, input-field, card, badge-* etc).

6. Create `src/types/index.ts` with TypeScript interfaces for every table in the schema.

7. Create `src/lib/supabase.ts` using `@supabase/ssr` — browser client and server client.
   Create `src/lib/supabase-admin.ts` — service role client for API routes only.
   Create `src/lib/utils.ts` — cn(), formatDate(), formatCurrency(), generateMemberId().
   Create `src/lib/validations.ts` — Zod schemas for every form.
   Create `src/lib/whatsapp.ts` — Twilio WhatsApp send helper (server only).

8. Create `supabase/migrations/001_schema.sql` — all 13 tables exactly as in CLAUDE.md.
   Create `supabase/migrations/002_rls.sql` — all RLS policies with ::uuid casts.
   Create `supabase/migrations/003_indexes.sql` — all indexes.
   Create `supabase/migrations/004_seeds.sql` — settings table seeds.

9. Create `src/middleware.ts` — protect /admin/*, /member/*, /upasabha/*/admin/* routes.

10. Create `src/app/layout.tsx` — root layout with metadata — title: Yogakshema Sabha.
    Create `src/app/globals.css`.
    Create `src/components/layout/StateNavbar.tsx` — full responsive navbar.
    Create `src/components/layout/StateFooter.tsx` — full footer with all links.

11. Create `src/app/page.tsx` — state home page with:
    hero section, stats bar (districts, upasabhas, members),
    what we offer section, upasabha directory teaser, CTA to register.

12. Create `src/app/(public)/about/page.tsx`
    Create `src/app/(public)/news/page.tsx` — fetches aggregated news via /api/state/feed
    Create `src/app/(public)/events/page.tsx` — fetches aggregated events
    Create `src/app/(public)/jobs/page.tsx` — fetches aggregated jobs
    Create `src/app/(public)/upasabhas/page.tsx` — directory grouped by district

13. Create `src/app/(public)/register-upasabha/page.tsx` — upasabha registration form
    with all fields from CLAUDE.md schema. On submit: POST /api/upasabha/register.

14. Create `src/app/(auth)/login/page.tsx` — OTP login:
    Step 1: enter mobile number → call Supabase OTP.
    Step 2: enter 6-digit OTP → verify → check admin_users table → redirect correctly.

15. Create `src/app/upasabha/[slug]/page.tsx` — public upasabha page showing
    the upasabha's name, district, president, local news and upcoming events.

16. Create the state admin panel:
    `src/app/admin/layout.tsx` — auth guard for state_admin role
    `src/app/admin/dashboard/page.tsx` — stats + pending upasabha approvals
    `src/app/admin/upasabhas/page.tsx` — list all upasabhas with approve/reject
    `src/app/admin/upasabhas/[id]/page.tsx` — detail view + approve action
    `src/components/layout/AdminSidebar.tsx`

17. Create API routes:
    `src/app/api/upasabha/register/route.ts` — INSERT into upasabhas (status=pending)
    `src/app/api/upasabha/approve/route.ts` — UPDATE status=approved (state_admin only)
    `src/app/api/state/feed/route.ts` — aggregated news+events+jobs query

After every file, verify it compiles. Fix any TypeScript errors before moving to the next file.
When Phase 1 is complete, run `npm run build` and fix all errors.
Then tell me Phase 1 is done and wait for me to say "start Phase 2".

Rules to follow at all times:
- Never use localStorage or sessionStorage
- Never expose SUPABASE_SERVICE_ROLE_KEY to the browser
- Always use ::uuid cast in RLS policies
- Use @supabase/ssr — never @supabase/auth-helpers-nextjs
- Every page must handle empty state gracefully — no crashes without data
- Every form must have Zod validation on client and server both
- No placeholder comments like // TODO — build it completely
