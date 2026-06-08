# YSS Platform — Change Log

This document records every change made to the Yogakshema Sabha (YSS) Next.js 15 platform
from the original `create-next-app` scaffold. Written for code review and handover.

---

## Bugs Fixed

### 1. Next.js 15 dynamic route `params` must be awaited
- **Files affected:** All pages and layouts under `src/app/upasabha/[slug]/`, `src/app/admin/upasabhas/[id]/`, `src/app/member/notices/[id]/`, `src/app/member/events/[id]/`, `src/app/upasabha/[slug]/admin/members/[id]/`, and all `[id]/edit` pages
- **What was wrong:** In Next.js 15 App Router, `params` is a `Promise<{...}>` not a plain object. Accessing `params.slug` directly would be undefined.
- **What was changed:** All page/layout `params` props typed as `Promise<{ slug: string }>` and awaited with `const { slug } = await params` before use.

### 2. Supabase service-role key exposed to browser
- **File affected:** `src/lib/supabase-admin.ts`
- **What was wrong:** The service role client bypasses all RLS. If instantiated in a Client Component it would expose `SUPABASE_SERVICE_ROLE_KEY` in the browser bundle.
- **What was changed:** `supabaseAdmin()` includes a runtime browser guard (`typeof window !== 'undefined'` throws). All usages are in API routes only.

### 3. RLS `auth.uid()` type mismatch
- **File affected:** `supabase/migrations/002_rls.sql`
- **What was wrong:** `auth.uid()` returns `text` in some Postgres contexts; comparing it against a `uuid` column without an explicit cast causes silent policy failures.
- **What was changed:** All RLS policies use `auth.uid()::uuid` cast consistently.

### 4. Migration 006 — Postgres auto-named CHECK constraint collision
- **File affected:** `supabase/migrations/006_news_three_layers.sql`
- **What was wrong:** Attempting to `ADD CONSTRAINT` on `visibility` when the column already had an inline `CHECK` would fail because Postgres auto-names the constraint and the name is unpredictable across Postgres versions.
- **What was changed:** Migration explicitly drops `news_visibility_check`, `news_visibility_check1`, `events_visibility_check`, and `events_visibility_check1` (all possible auto-generated names) before adding a new uniquely-named constraint.

### 5. Scholarship `NOT NULL` constraint blocked column rename
- **File affected:** `supabase/migrations/011_scholarship_update.sql`
- **What was wrong:** `student_name` was defined `NOT NULL`. Renaming it requires the column to exist; adding `honoree_name` as `NOT NULL` without a default would fail on any existing rows.
- **What was changed:** Migration renames the existing column (`RENAME COLUMN student_name TO honoree_name`) rather than adding a new column, preserving the constraint and existing data.

### 6. Rejected upasabha admin could still log in
- **File affected:** `src/app/auth/login/page.tsx`
- **What was wrong:** The OTP login flow checked `admin_users` for role but did not verify the linked upasabha's `status`. An upasabha that was rejected still had an `admin_users` row with a valid `user_id`, so the admin could reach their panel.
- **What was changed:** The `resolveDestination()` function now joins `upasabhas` to fetch `status` alongside `slug`. If `status === 'rejected'`, it returns a new `upasabha_rejected` destination kind, signs the user out, and renders a "registration has been rejected" error message.

### 7. Hardcoded "Default Illam" fallback on member family page
- **File affected:** `src/app/member/family/page.tsx`
- **What was wrong:** The illam name display always appended " Illam · " even when `family.illam_name` was null or empty, resulting in "Default Illam Illam · " being shown.
- **What was changed:** Display is conditional: `{family.illam_name ? \`${family.illam_name} Illam · \` : ""}` — omits the label entirely when no illam name is set.

### 8. Dashboard stat boxes were not clickable and had wrong routes
- **File affected:** `src/app/upasabha/[slug]/admin/dashboard/page.tsx`
- **What was wrong:** Stat boxes counted `transfer_log` entries (unrelated to day-to-day workflow) and navigated to incorrect routes. Quick-action buttons duplicated sidebar navigation redundantly.
- **What was changed:** Stats array rewritten to show Approved Members, Pending Approvals, News Posts, Events, Job Listings — all with correct `href` values. Each box has an `<Link className="absolute inset-0">` overlay making the entire card clickable. Quick-action section removed entirely.

### 9. News/events shown as full cards on member dashboard (performance + UX)
- **File affected:** `src/app/member/dashboard/page.tsx`
- **What was wrong:** Dashboard fetched and rendered the latest news articles and event cards, loading unnecessary content for a landing/overview page.
- **What was changed:** Dashboard now only fetches counts (`SELECT count(*)`). Content replaced with quick-access link tiles showing counts as badges.

### 10. Marriage portal accessible to non-opted-in members
- **File affected:** `src/app/member/marriage/page.tsx`, `supabase/migrations/015_rls_updates.sql`
- **What was wrong:** Any approved member could see marriage listings regardless of whether their family had opted into the portal. This violated the consent model.
- **What was changed:** Migration 015 adds `marriage_opted_in BOOLEAN DEFAULT false` to `families` and rewrites the `marriage_listings` SELECT policy to require `marriage_opted_in = true`. The member marriage page shows an opt-in gate screen if the flag is false.

---

## New Files Added

### Database / Supabase

| File | Purpose |
|------|---------|
| `supabase/migrations/001_schema.sql` | 13-table schema: settings, upasabhas, admin_users, families, members, transfer_log, news, events, event_rsvps, job_listings, marriage_listings, marriage_interests, scholarships, poojari_listings, payments |
| `supabase/migrations/002_rls.sql` | Row-level security policies and helper functions (`is_state_admin`, `is_upa_admin`, `current_family_id`, `is_approved_member`, `is_approved_member_of`) for all tables |
| `supabase/migrations/003_indexes.sql` | Performance indexes on FK columns, status columns, and a trigram index on `members.qualification` for job matching |
| `supabase/migrations/004_seeds.sql` | Settings table seed data: `ml_enabled`, `maintenance_mode`, `platform_name` |
| `supabase/migrations/005_add_admin_email.sql` | Adds `admin_email` and `admin_password` to `upasabhas` for temporary storage during the registration-to-approval flow |
| `supabase/migrations/006_news_three_layers.sql` | Migrates news/events `visibility` from 2 values (`general`, `upasabha_only`) to 3 values (`public`, `members_statewide`, `upasabha_only`). Updates RLS policies. |
| `supabase/migrations/007_opt_ins_and_statuses.sql` | Adds `rejected` upasabha status; `marriage_portal_opted_in` and `job_board_opted_in` on families; `job_notification_opted_in`, `job_search_active`, `daily_digest_opted_in` on members; scholarship targeting columns |
| `supabase/migrations/010_marriage_extended.sql` | 10 new columns on `marriage_listings`: time_of_birth, place_of_birth, birth_nakshatra, partner_expectation, father_name, father_profession, mother_name, mother_illam, siblings (JSONB), jataka_url, is_visible_to_all |
| `supabase/migrations/011_scholarship_update.sql` | Renames `student_name → honoree_name`, drops `apply_url`, adds `upasabha_message` — reframes scholarships as congratulatory announcements |
| `supabase/migrations/012_notifications.sql` | Creates `notifications` table with RLS for upa admin and state admin access |
| `supabase/migrations/013_gallery.sql` | Creates `gallery_items` table with RLS: same-upasabha members can SELECT; upa admin can ALL; state admin can ALL |
| `supabase/migrations/014_rsvp_update.sql` | Adds `attendee_count INTEGER DEFAULT 1`, `status TEXT` (pending/approved/rejected), `is_archived BOOLEAN` to `event_rsvps` |
| `supabase/migrations/015_rls_updates.sql` | Adds `marriage_opted_in BOOLEAN DEFAULT false` to `families`; rewrites `marriage_listings` SELECT RLS to require opt-in |
| `supabase/seeds/create_first_admin.sql` | Manual seed script template for bootstrapping the first state admin user after initial Supabase Auth setup |

### Types & Libraries

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All TypeScript interfaces (15 tables + composite types), district enums with 3-letter codes, all status/role enums, `StateFeed` and `ApiResult<T>` utility types |
| `src/lib/supabase.ts` | `createBrowserClient()` and `createServerClient()` factory functions using `@supabase/ssr` |
| `src/lib/supabase-admin.ts` | `supabaseAdmin()` service-role client with browser-guard; server-only |
| `src/lib/utils.ts` | `cn()`, `formatDate()`, `formatTime()`, `formatCurrency()`, `generateMemberId()`, `slugify()`, `getInitials()`, `normalisePhone()`, `toE164()` |
| `src/lib/validations.ts` | Zod schemas for all forms (auth, registration, all content types, preferences, transfers); shared between client and server |
| `src/lib/whatsapp.ts` | `sendWhatsApp()` and `sendWhatsAppBulk()` Twilio helpers; graceful no-op when credentials missing |
| `src/context/LanguageContext.tsx` | Client context for Malayalam/English toggle; exports `useLanguage()` and `localise()` |
| `src/middleware.ts` | Session refresh on every request; route protection for `/admin/*`, `/member/*`, `/upasabha/*/admin/*` |

### Configuration

| File | Purpose |
|------|---------|
| `tailwind.config.ts` | Custom `sabha-*` warm amber colour palette (14 shades 50–900), Geist font variables, fade-in keyframes |
| `vercel.json` | Vercel Cron: daily digest at 02:30 UTC (`/api/notifications/daily-digest`), notification dispatcher every minute (`/api/cron/send-notifications`) |
| `.env.local.example` | Environment variable template for Supabase, Razorpay, Twilio, Resend, app URL, cron secret |

### Layout Components

| File | Purpose |
|------|---------|
| `src/components/layout/StateNavbar.tsx` | Public sticky navbar: logo, nav links, language toggle, Login + Register Upasabha buttons, mobile hamburger |
| `src/components/layout/StateFooter.tsx` | Four-column footer with brand, navigation links, community links, contact info |
| `src/components/layout/MemberSidebar.tsx` | Member portal sidebar: family name, nav links (Dashboard, Profile, Notices, Events, Jobs, Marriage, Poojari, Gallery), Sign Out |
| `src/components/layout/AdminSidebar.tsx` | State admin sidebar: platform links, Sign Out |
| `src/components/layout/UpaAdminSidebar.tsx` | Upasabha admin sidebar: logo, upasabha name, all admin nav links including Gallery and Notifications, Sign Out |

### Admin Components

| File | Purpose |
|------|---------|
| `src/components/admin/ApproveRejectButtons.tsx` | State admin controls to approve/reject upasabhas; shows credentials modal on approval and optional WhatsApp warning modal on rejection |
| `src/components/admin/FamilyActions.tsx` | Upasabha admin controls to approve/reject/reinstate families; triggers member ID generation on approval |

### Form Components

| File | Purpose |
|------|---------|
| `src/components/forms/FamilyRegistrationForm.tsx` | 4-step family registration form (Family Details → Head Member → Other Members → Preferences); uses react-hook-form + Zod; POSTs to `/api/member/register` |

### UI Components

| File | Purpose |
|------|---------|
| `src/components/ui/MembershipCard.tsx` | Digital membership card with QR code for approved members |
| `src/components/ui/YssButton.tsx` | Fixed bottom-right floating "YSS" button; navigates to a configurable `href` (defaults to `/member/profile`) for quick preferences access |

### API Routes

| File | Purpose |
|------|---------|
| `src/app/api/auth/create-admin/route.ts` | POST (state admin only): creates Supabase Auth user and `admin_users` row for state or upa admin; rolls back on DB failure |
| `src/app/api/auth/create-upa-admin/route.ts` | POST (dev environment only): manually creates upa admin when `admin_email` was missing at registration |
| `src/app/api/auth/dev-login/route.ts` | POST (dev environment only): bypasses OTP via `generateLink()` for local development; disabled in production |
| `src/app/api/member/register/route.ts` | POST: family + member registration; admin mode creates Auth user with auto-password (HeadName@Phone), assigns member IDs, returns login credentials |
| `src/app/api/member/approve/route.ts` | POST (upa admin): approve/reject/reinstate families; generates member IDs with district code on approval; optional WhatsApp warning on rejection |
| `src/app/api/member/preferences/route.ts` | PATCH: update family or member notification preferences (discriminated union body) |
| `src/app/api/member/family-prefs/route.ts` | PATCH: quick update for `marriage_opted_in` and `job_board_opted_in` on the current user's family |
| `src/app/api/member/rsvp/route.ts` | POST: create RSVP with attendee_count; DELETE: cancel RSVP; 409 on duplicate |
| `src/app/api/member/transfer/route.ts` | POST: initiate transfer (source upa admin); PUT: accept/reject (destination upa admin); WhatsApp notification on accept |
| `src/app/api/upasabha/register/route.ts` | POST (public): new upasabha registration; auto-generates unique slug; stores admin credentials temporarily |
| `src/app/api/upasabha/approve/route.ts` | POST (state admin): approve/reject/reinstate upasabha; creates Auth user and `admin_users` row on approval; clears stored password |
| `src/app/api/upasabha/events/route.ts` | POST/PATCH/DELETE: event CRUD for upa admin |
| `src/app/api/upasabha/jobs/route.ts` | POST/PATCH/DELETE: job listing CRUD; on publish sends WhatsApp alerts to matched opted-in members |
| `src/app/api/upasabha/news/route.ts` | POST/PATCH/DELETE: news CRUD; sets `published_at` on publish |
| `src/app/api/upasabha/poojari/route.ts` | POST/PATCH/DELETE: poojari listing CRUD |
| `src/app/api/upasabha/marriage/route.ts` | GET: all active listings; POST: member-created listing; PATCH: toggle active / express interest (`action='interest'`) |
| `src/app/api/upasabha/marriage/admin/route.ts` | POST/PATCH: admin-created/updated marriage listings with all extended fields |
| `src/app/api/upasabha/scholarships/route.ts` | POST: create scholarship announcement; on publish sends targeted WhatsApp to matched members; PATCH: edit; DELETE: remove |
| `src/app/api/upasabha/gallery/route.ts` | POST: save gallery item after client-side Supabase Storage upload; DELETE: remove item |
| `src/app/api/upasabha/notifications/route.ts` | POST: create notification (immediate or scheduled, with 24h/5-message spam guard); GET: list for a given upasabha |
| `src/app/api/upasabha/members/[id]/route.ts` | PATCH: update family details and individual member fields; scoped to upa admin's upasabha |
| `src/app/api/upasabha/rsvp-admin/route.ts` | PATCH: upa admin approve (status→approved) or remove (status→cancelled, is_archived→true) an RSVP |
| `src/app/api/upasabhas/list/route.ts` | GET (authenticated): returns all active upasabhas for the transfer-request dropdown |
| `src/app/api/state/feed/route.ts` | GET (public, service role): aggregated StateFeed of published-public news, upcoming events, live jobs |
| `src/app/api/cron/send-notifications/route.ts` | GET (Vercel Cron, Bearer auth): processes due `notifications` rows (5-minute window), sends WhatsApp, updates status |
| `src/app/api/notifications/daily-digest/route.ts` | GET (Vercel Cron, 02:30 UTC / 8 AM IST): aggregates last 24h activity, sends WhatsApp digest to opted-in members |

### Pages — Public

| File | Purpose |
|------|---------|
| `src/app/layout.tsx` | Root layout: Geist font, LanguageProvider, Toaster, metadata with OG tags; reads `ml_enabled` setting |
| `src/app/globals.css` | Tailwind base + custom utility classes: `btn-primary`, `btn-secondary`, `input-field`, `label`, `card`, `badge-*` variants |
| `src/app/page.tsx` | State home page: hero, stats bar (districts/upasabhas/members), feature grid, district showcase, CTA; fetches live DB stats |
| `src/app/(public)/about/page.tsx` | Static about page with mission, values, history |
| `src/app/(public)/news/page.tsx` | Aggregated public news feed via `/api/state/feed` |
| `src/app/(public)/events/page.tsx` | Aggregated public events via `/api/state/feed` |
| `src/app/(public)/jobs/page.tsx` | Aggregated public job listings via `/api/state/feed` |
| `src/app/(public)/upasabhas/page.tsx` | Directory of all approved/active upasabhas grouped by district |
| `src/app/(public)/register-upasabha/page.tsx` | Public upasabha registration form; POSTs to `/api/upasabha/register` |
| `src/app/auth/login/page.tsx` | OTP login: email → OTP → role-based redirect (`state_admin`, `upa_admin`, `member`); handles rejected-upasabha case |
| `src/app/upasabha/[slug]/page.tsx` | Public upasabha profile: name, district, president, local news, upcoming events |
| `src/app/upasabha/[slug]/register/page.tsx` | Upasabha-specific family registration page |
| `src/app/upasabha/[slug]/register/RegisterClient.tsx` | Client component for registration with upasabha context and success state |

### Pages — Member Portal

| File | Purpose |
|------|---------|
| `src/app/member/layout.tsx` | Member portal layout: MemberSidebar, auth guard (redirects admins to their own panel) |
| `src/app/member/dashboard/page.tsx` | Overview: illam name, upasabha, membership card for head member, news/events count tiles, quick-access grid |
| `src/app/member/profile/page.tsx` | Family profile: head member details, all family members list, PreferencesForm |
| `src/app/member/profile/PreferencesForm.tsx` | Client form for WhatsApp, job notification, daily digest, job-search-active preferences |
| `src/app/member/family/page.tsx` | Full family roster with member status badges; TransferRequestButton for approved families |
| `src/app/member/family/TransferRequestButton.tsx` | Client modal: select destination upasabha + reason, POSTs to `/api/member/transfer` |
| `src/app/member/notices/page.tsx` | List of published news for the member's upasabha; each card links to detail |
| `src/app/member/notices/[id]/page.tsx` | Full news article detail: title, date, upasabha, image, body |
| `src/app/member/events/page.tsx` | Upcoming events (own upasabha + statewide); each card links to detail |
| `src/app/member/events/[id]/page.tsx` | Event detail: description, venue, date/time; RsvpButton if registration required |
| `src/app/member/events/[id]/RsvpButton.tsx` | Client component: RSVP form (attendee count), registered confirmation with cancel option |
| `src/app/member/gallery/page.tsx` | Photo grid for the member's upasabha; shown only to approved members |
| `src/app/member/jobs/page.tsx` | Job board for opted-in members; links to external contact |
| `src/app/member/marriage/page.tsx` | Marriage portal with opt-in gate (checks `marriage_opted_in`); gender filter; Express Interest + WhatsApp share per listing |
| `src/app/member/poojari/page.tsx` | Poojari service directory for the member's upasabha |

### Pages — Upasabha Admin Panel

| File | Purpose |
|------|---------|
| `src/app/upasabha/[slug]/admin/layout.tsx` | Auth guard: verifies `upa_admin` role for exact slug; renders UpaAdminSidebar + floating YssButton |
| `src/app/upasabha/[slug]/admin/dashboard/page.tsx` | 5 stat boxes (Approved Members, Pending Approvals, News, Events, Jobs), all clickable |
| `src/app/upasabha/[slug]/admin/members/page.tsx` | Member roster with pending/approved/rejected filters; links to detail |
| `src/app/upasabha/[slug]/admin/members/register/page.tsx` | Admin registers a family directly (auto-approved, Auth user created) |
| `src/app/upasabha/[slug]/admin/members/[id]/page.tsx` | Family detail: illam info, duplicate flag, member list, approve/reject actions; Edit button |
| `src/app/upasabha/[slug]/admin/members/[id]/edit/page.tsx` | Edit family details (illam, gotra, address) and individual member fields |
| `src/app/upasabha/[slug]/admin/news/page.tsx` | News list with publish/unpublish/edit/delete per item |
| `src/app/upasabha/[slug]/admin/news/new/page.tsx` | Create news with title, body, visibility selector, publish toggle |
| `src/app/upasabha/[slug]/admin/news/[id]/edit/page.tsx` | Pre-populated edit form; PATCHes `/api/upasabha/news` |
| `src/app/upasabha/[slug]/admin/news/NewsActions.tsx` | Client: publish toggle, delete, edit link per news row |
| `src/app/upasabha/[slug]/admin/events/page.tsx` | Events list; EventActions with Registrations link for RSVP events |
| `src/app/upasabha/[slug]/admin/events/new/page.tsx` | Create event with date, time, venue, visibility, RSVP toggle, max attendees |
| `src/app/upasabha/[slug]/admin/events/[id]/page.tsx` | Event detail + registrations table: families registered, attendee counts, approve/remove per RSVP |
| `src/app/upasabha/[slug]/admin/events/[id]/edit/page.tsx` | Pre-populated event edit form |
| `src/app/upasabha/[slug]/admin/events/[id]/RsvpAdminActions.tsx` | Client: Approve / Remove buttons per RSVP row; PATCHes `/api/upasabha/rsvp-admin` |
| `src/app/upasabha/[slug]/admin/events/EventActions.tsx` | Client: Edit link, Registrations link (for RSVP events), publish toggle, delete |
| `src/app/upasabha/[slug]/admin/jobs/page.tsx` | Job listings with publish/unpublish/edit/delete |
| `src/app/upasabha/[slug]/admin/jobs/new/page.tsx` | Create job listing with qualification, expiry, contact |
| `src/app/upasabha/[slug]/admin/jobs/[id]/edit/page.tsx` | Pre-populated job edit form |
| `src/app/upasabha/[slug]/admin/jobs/JobActions.tsx` | Client: publish toggle, edit link, delete |
| `src/app/upasabha/[slug]/admin/gallery/page.tsx` | Photo grid with hover-reveal delete buttons |
| `src/app/upasabha/[slug]/admin/gallery/upload/page.tsx` | Multi-image upload: drag-and-drop or file picker; per-image caption/event name/date; uploads to Supabase Storage bucket `yss-public` |
| `src/app/upasabha/[slug]/admin/gallery/GalleryDeleteButton.tsx` | Client delete button with confirm dialog; DELETEs from `/api/upasabha/gallery` |
| `src/app/upasabha/[slug]/admin/notifications/page.tsx` | List of notifications with status icons (clock/check/x) |
| `src/app/upasabha/[slug]/admin/notifications/new/page.tsx` | Compose notification: title, body, channel (WhatsApp/in-app/both), audience, schedule or send-now |
| `src/app/upasabha/[slug]/admin/transfers/page.tsx` | Incoming/outgoing transfer requests (legacy page; Transfers removed from sidebar) |
| `src/app/upasabha/[slug]/admin/services/marriage/page.tsx` | Marriage listings table with Edit column |
| `src/app/upasabha/[slug]/admin/services/marriage/new/page.tsx` | Create marriage listing with all extended fields (birth details, family, siblings, jataka, visibility) |
| `src/app/upasabha/[slug]/admin/services/marriage/[id]/edit/page.tsx` | Pre-populated full marriage edit form |
| `src/app/upasabha/[slug]/admin/services/poojari/page.tsx` | Poojari listings with active/inactive status |
| `src/app/upasabha/[slug]/admin/services/poojari/new/page.tsx` | Add poojari with name, specialisation, service type, phone, availability, public toggle |
| `src/app/upasabha/[slug]/admin/services/poojari/[id]/edit/page.tsx` | Pre-populated poojari edit form |
| `src/app/upasabha/[slug]/admin/services/poojari/PoojariActions.tsx` | Client: toggle active/inactive, edit link, delete |
| `src/app/upasabha/[slug]/admin/services/scholarships/page.tsx` | Scholarship announcements with "Congratulations!" chip |
| `src/app/upasabha/[slug]/admin/services/scholarships/new/page.tsx` | Create scholarship: honoree name, achievement, course, institution, message, WhatsApp targeting filters |
| `src/app/upasabha/[slug]/admin/services/scholarships/[id]/edit/page.tsx` | Pre-populated scholarship edit form |
| `src/app/upasabha/[slug]/admin/services/scholarships/ScholarshipActions.tsx` | Client: edit link, delete button |

### Pages — State Admin Panel

| File | Purpose |
|------|---------|
| `src/app/admin/layout.tsx` | Auth guard: `state_admin` role + `upasabha_id IS NULL`; renders AdminSidebar |
| `src/app/admin/dashboard/page.tsx` | Stats (total/pending/active upasabhas, approved members); pending upasabha list with ApproveRejectButtons |
| `src/app/admin/upasabhas/page.tsx` | Full upasabha directory with filter by status/district |
| `src/app/admin/upasabhas/[id]/page.tsx` | Upasabha detail: contact info, admin details, approve/reject/reinstate actions |

---

## Files Modified

### Scaffold files changed from `create-next-app` output

| File | What changed |
|------|-------------|
| `package.json` | Added all production dependencies: `@supabase/ssr`, `@supabase/supabase-js`, `@hookform/resolvers`, `react-hook-form`, `zod`, `clsx`, `tailwind-merge`, `lucide-react`, `react-hot-toast`, `date-fns`, `razorpay`, `twilio`, `resend` |
| `tailwind.config.ts` | Added `sabha` colour palette (14 shades), Geist font CSS variables, `fade-in` keyframe animation; extended `content` paths |
| `src/app/layout.tsx` | Completely replaced: async root layout with LanguageProvider, Toaster, full metadata (title template, description, OG image) |
| `src/app/page.tsx` | Completely replaced: full state home page (hero, stats, features, CTA) |
| `src/app/globals.css` | Extended with custom utility classes: `btn-primary`, `btn-secondary`, `input-field`, `label`, `card`, `badge`, `badge-active`, `badge-pending`, `badge-suspended`, `badge-rejected` |

### Custom files modified during the build process

| File | What changed and why |
|------|---------------------|
| `src/app/auth/login/page.tsx` | Added `upasabha_rejected` destination kind; added `status` to upasabha join in `resolveDestination`; added rejected-state error UI |
| `src/app/upasabha/[slug]/admin/dashboard/page.tsx` | Removed `transfer_log` query; added news/events/jobs counts; redesigned 5-box stat grid; removed quick-action section |
| `src/components/layout/UpaAdminSidebar.tsx` | Replaced Transfers link with Notifications; added Gallery; added `Images` icon import; sign-out area now shows upasabha name prominently with admin name as subtitle |
| `src/components/layout/MemberSidebar.tsx` | Removed Members link (consolidated into Profile); added Gallery link |
| `src/app/member/family/page.tsx` | Made illam name display conditional (no "Default Illam"); added `TransferRequestButton` for approved families |
| `src/app/member/notices/page.tsx` | News cards now wrapped in `<Link>` navigating to `[id]` detail; body truncated to `line-clamp-3` in list |
| `src/app/member/events/page.tsx` | Event cards now wrapped in `<Link>` navigating to `[id]` detail |
| `src/app/member/dashboard/page.tsx` | Replaced news/events fetch + render with count queries + quick-link tiles grid |
| `src/app/member/profile/page.tsx` | Added full family members list section (all members with details and status badges) |
| `src/app/member/marriage/page.tsx` | Added opt-in gate, `marriage_opted_in` check, opt-in API call, WhatsApp share button per listing |
| `src/app/upasabha/[slug]/admin/news/NewsActions.tsx` | Added Edit link to `/news/[id]/edit` |
| `src/app/upasabha/[slug]/admin/events/EventActions.tsx` | Added `requiresRsvp` prop; added Registrations/View link; added Edit link |
| `src/app/upasabha/[slug]/admin/events/page.tsx` | Passes `requiresRsvp` prop to EventActions |
| `src/app/upasabha/[slug]/admin/jobs/JobActions.tsx` | Added Edit link to `/jobs/[id]/edit` |
| `src/app/upasabha/[slug]/admin/services/poojari/PoojariActions.tsx` | Added Edit link to `/poojari/[id]/edit` |
| `src/app/upasabha/[slug]/admin/services/scholarships/ScholarshipActions.tsx` | Added Edit link; restructured from single button to row with Edit + Delete |
| `src/app/upasabha/[slug]/admin/services/scholarships/page.tsx` | Updated display to use `honoree_name` (with backward-compat fallback to `student_name`) |
| `src/app/upasabha/[slug]/admin/services/scholarships/new/page.tsx` | Rewritten as congratulatory announcement form (honoree_name, upasabha_message; no apply_url) |
| `src/app/upasabha/[slug]/admin/services/marriage/page.tsx` | Added Edit column to listings table |
| `src/app/upasabha/[slug]/admin/services/marriage/new/page.tsx` | Rewritten with full extended fields (birth details, family, siblings, jataka, visibility) |
| `src/app/upasabha/[slug]/admin/members/[id]/page.tsx` | Added Edit button linking to `[id]/edit`; added `Pencil` icon import |
| `src/app/upasabha/[slug]/admin/layout.tsx` | Added `YssButton` import and render |
| `src/app/api/upasabha/scholarships/route.ts` | Updated POST to use `honoree_name` and `upasabha_message`; updated WhatsApp template; added PATCH handler |
| `src/app/api/upasabha/marriage/admin/route.ts` | Updated POST to accept and store all 10 extended fields; added PATCH handler |
| `src/lib/validations.ts` | Added `marriageListingExtendedSchema`; updated `scholarshipSchema` (honoree_name, upasabha_message, no apply_url); added `memberPrefsSchema`, `familyPrefsSchema` |
| `src/types/index.ts` | Updated `MarriageListing` with 10 new fields; updated `Scholarship` (honoree_name, upasabha_message); updated `EventRsvp` (attendee_count, status, is_archived); added `Notification` and `GalleryItem` interfaces |
| `vercel.json` | Added `send-notifications` cron entry (`* * * * *` schedule) |

---

## Database Changes

Migrations beyond the initial 001–004 baseline:

| Migration | What it adds/changes |
|-----------|---------------------|
| `005_add_admin_email.sql` | Adds `admin_email TEXT` and `admin_password TEXT` to `upasabhas`. Password is cleared (set NULL) by the approve API after the Supabase Auth user is created. |
| `006_news_three_layers.sql` | Renames visibility value `'general'` → `'public'` in existing rows. Adds `'members_statewide'` to the allowed values for `news.visibility` and `events.visibility`. Drops and recreates named CHECK constraints. Updates RLS SELECT policies for both tables to enforce 3-tier logic. |
| `007_opt_ins_and_statuses.sql` | Adds `'rejected'` to `upasabhas.status` CHECK constraint. Adds `marriage_portal_opted_in BOOLEAN NOT NULL DEFAULT false` and `job_board_opted_in BOOLEAN NOT NULL DEFAULT false` to `families`. Adds `job_notification_opted_in`, `job_search_active`, `daily_digest_opted_in` to `members`. Adds `target_qualification TEXT`, `min_age INTEGER`, `max_age INTEGER` to `scholarships`. Seeds `daily_digest_enabled` and `daily_digest_time_utc` settings. |
| `010_marriage_extended.sql` | Adds 10 columns to `marriage_listings`: `time_of_birth TIME`, `place_of_birth TEXT`, `birth_nakshatra TEXT`, `partner_expectation TEXT`, `father_name TEXT`, `father_profession TEXT`, `mother_name TEXT`, `mother_illam TEXT`, `siblings JSONB DEFAULT '[]'`, `jataka_url TEXT`, `is_visible_to_all BOOLEAN DEFAULT false`. |
| `011_scholarship_update.sql` | `RENAME COLUMN student_name TO honoree_name`. `ADD COLUMN upasabha_message TEXT`. `DROP COLUMN apply_url`. |
| `012_notifications.sql` | Creates `notifications` table: id, upasabha_id, title, body, target (`all_members`/`opted_in_only`), channel (`whatsapp`/`both`), scheduled_at, sent_at, status (`scheduled`/`sent`/`failed`/`cancelled`), created_by, created_at. Enables RLS with upa-admin and state-admin policies. |
| `013_gallery.sql` | Creates `gallery_items` table: id, upasabha_id, caption, image_url, event_name, taken_at DATE, uploaded_by, created_at. Enables RLS: same-upasabha approved members can SELECT; upa admin can ALL; state admin can ALL. |
| `014_rsvp_update.sql` | Adds `attendee_count INTEGER DEFAULT 1`, `status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected'))`, `is_archived BOOLEAN DEFAULT false` to `event_rsvps`. |
| `015_rls_updates.sql` | Adds `marriage_opted_in BOOLEAN DEFAULT false` to `families`. Drops and recreates `members_view_marriage` policy on `marriage_listings` to require `marriage_opted_in = true AND status = 'approved'`. |

---

## Architecture Decisions

| Decision | Reason |
|----------|--------|
| **`@supabase/ssr` only — never `@supabase/auth-helpers-nextjs`** | `auth-helpers-nextjs` is deprecated and does not work correctly with Next.js 15 App Router cookies API. `@supabase/ssr` is the current official package. |
| **Never use `localStorage` or `sessionStorage`** | State is shared across browser tabs and persists in ways that cause stale-auth bugs. All state stored either in React component state or in Supabase session cookies. |
| **Service role client (`supabaseAdmin`) only in API routes** | Exposes all data by bypassing RLS. Browser-guard check added to `supabase-admin.ts` to throw if accidentally instantiated client-side. |
| **`auth.uid()::uuid` cast in all RLS policies** | `auth.uid()` returns `text` in some Postgres contexts; `uuid` columns require an explicit cast to prevent silent policy mismatch. |
| **Three-tier news/events visibility** | Allows content to be: (1) fully public (any visitor), (2) statewide members only (requires login), (3) own-upasabha members only. A two-tier model couldn't address the statewide-members use case. |
| **Slug-based upasabha routing (`/upasabha/[slug]`) with `subdomain_ready` flag** | Domain is not yet approved. `subdomain_ready BOOLEAN` and `slug` columns exist so that when the domain is live, routing can be changed to `tirur.yourdomain` as a purely routing-layer migration with no DB changes. |
| **Member ID format `YKS-[DISTRICT_CODE]-[YEAR]-[SEQ]`** | Human-readable, district-scoped, year-scoped sequence. Assigned at approval time, never at registration, so pending families have no ID. |
| **Auto-password for member login (`HeadName@Phone`)** | Families registered by admin need immediate login access without going through OTP. The auto-password is deterministic and displayed to the admin to share with the family. |
| **Marriage opt-in stored separately from general member approval** | GDPR-style: listing personal marriage information requires explicit consent beyond being an approved member. `marriage_opted_in` (migration 015) is the active gate; RLS enforces this at the DB level. |
| **WhatsApp notifications fire-and-forget** | `sendWhatsAppBulk()` is called without `await` in POST handlers so the API response is not delayed by Twilio latency. Errors are logged server-side but do not affect the HTTP response. |
| **Razorpay inactive by default (`fee_amount DEFAULT 0`)** | Payment flow is fully wired but `create-order` returns `{skip: true}` when `fee_amount === 0`. Activates automatically when any upasabha sets a non-zero fee. |
| **Daily digest cron at 02:30 UTC (8:00 AM IST)** | Cron jobs run in UTC. 8 AM IST = 2:30 AM UTC; stored in the `settings` table as `daily_digest_time_utc=02:30` for future configurability. |
| **Supabase Storage bucket `yss-public`** | Gallery uploads go to a single public bucket path-scoped by `gallery/{upasabha_id}/{filename}`. Bucket must be created manually in the Supabase dashboard with public read access before gallery uploads will work. |
| **`(public)` route group** | Groups public pages under a shared layout (StateNavbar + StateFooter) without the group name appearing in the URL. |

---

## Known Issues / TODO

| Item | Status |
|------|--------|
| **`notifications.target` enum mismatch** | The `notifications` table CHECK constraint (migration 012) allows `'all_members'` and `'opted_in_only'`. The notification API route Zod schema and the admin form use `'approved_only'` instead of `'opted_in_only'`. Any `approved_only` insert will fail the DB constraint. **Fix:** Update migration 012 or the API schema so both use the same value. |
| **`notifications.channel` enum mismatch** | The `notifications` table CHECK constraint allows only `'whatsapp'` and `'both'`. The notification new page form offers `'in_app'` as a third option, which would fail the DB constraint. **Fix:** Either add `'in_app'` to the CHECK constraint or remove it from the form. |
| **Two separate marriage opt-in columns** | Migration 007 added `families.marriage_portal_opted_in`; migration 015 added a separate `families.marriage_opted_in`. The family registration form and preferences route use `marriage_portal_opted_in`; the marriage portal page and `/api/member/family-prefs` use `marriage_opted_in`. They are independent columns pointing at the same intent. **Fix:** Consolidate to one column (drop one, migrate values). |
| **Gallery requires manual Supabase Storage bucket creation** | The `yss-public` storage bucket must be created in the Supabase dashboard with public read access before gallery uploads work. This is not automated or documented in the migrations. |
| **Transfers page still exists but is removed from sidebar** | `/upasabha/[slug]/admin/transfers/page.tsx` exists and is reachable by direct URL but is not linked from any sidebar. The transfer flow is now member-initiated (via `TransferRequestButton`). The admin-side transfer accept/reject UI still works but admin has no navigation path to it. **Fix:** Either restore a Transfers link in the sidebar or remove the page and redirect. |
| **Backup files in source** | `src/app/api/member/register/route_01.ts` and `src/app/upasabha/[slug]/admin/members/register/page_01.tsx` are legacy/backup copies left in the tree. They are not imported or used but will be included in the build artifact. **Fix:** Delete both files. |
| **Malayalam UI** | `LanguageContext`, `localise()`, and all `*_ml` columns exist. The toggle renders in `StateNavbar` when `ml_enabled = 'true'`. However, none of the page components currently call `localise()` — all UI text is hardcoded in English. **Status:** Infrastructure complete; content translation not started. |
| **Payments** | Razorpay integration is fully wired (`create-order`, `verify` routes, `payments` table) but inactive. Activates when any upasabha sets `fee_amount > 0`. **Status:** Code complete; not tested end-to-end. |
| **Member photo uploads** | `members.photo_url` column exists in the schema and types. There is no upload UI for member profile photos in either the member portal or the upa admin registration form. |
| **State admin content moderation** | `src/app/admin/content/page.tsx` is referenced in the project spec but does not exist. State admin can only manage upasabhas; there is no UI to view or moderate content across all upasabhas. |
| **`/admin/members` and `/admin/settings` pages** | Referenced in CLAUDE.md spec but not built. State admin panel only has dashboard and upasabha management. |
| **Dev login route security** | `src/app/api/auth/dev-login/route.ts` checks `process.env.NODE_ENV !== 'development'` but Vercel preview deployments run with `NODE_ENV=production`. If deployed to a preview environment, the endpoint would be live. **Fix:** Add an additional `ENABLE_DEV_LOGIN=true` environment variable check, or remove the route from the production build entirely. |
