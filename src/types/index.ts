/**
 * Yogakshema Sabha — shared TypeScript types.
 *
 * One interface per database table (see supabase/migrations/001_schema.sql),
 * plus the enums, district metadata and API payload shapes used across the app.
 */

/* ────────────────────────────────────────────────────────────
 * Districts (Kerala has 14)
 * ──────────────────────────────────────────────────────────── */

export const DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
] as const;

export type District = (typeof DISTRICTS)[number];

/** District → 3-letter code used in member IDs (YKS-MLP-2024-0042). */
export const DISTRICT_CODES: Record<District, string> = {
  Thiruvananthapuram: "TVM",
  Kollam: "KLM",
  Pathanamthitta: "PTA",
  Alappuzha: "ALP",
  Kottayam: "KTM",
  Idukki: "IDK",
  Ernakulam: "EKM",
  Thrissur: "TSR",
  Palakkad: "PKD",
  Malappuram: "MLP",
  Kozhikode: "KZD",
  Wayanad: "WYD",
  Kannur: "KNR",
  Kasaragod: "KSD",
};

/* ────────────────────────────────────────────────────────────
 * Enums (mirror the CHECK constraints in the schema)
 * ──────────────────────────────────────────────────────────── */

export type AdminRole = "state_admin" | "upa_admin";

/** 'rejected' = registration denied (never approved).
 *  'suspended' = was approved/active, later suspended by state admin. */
export type UpasabhaStatus = "pending" | "approved" | "active" | "rejected" | "suspended";

export type FamilyStatus = "pending" | "approved" | "rejected" | "suspended";
export type MemberStatus = "pending" | "approved" | "rejected";
export type TransferStatus = "pending" | "accepted" | "rejected";

/**
 * Three-tier news/events visibility.
 *  'public'            – visible to anyone, no login required (old: 'general')
 *  'members_statewide' – any approved member of any upasabha (NEW)
 *  'upasabha_only'     – members of the posting upasabha only
 *
 * Only state admin (via service role) may post 'members_statewide'.
 * Upasabha admins may post 'public' or 'upasabha_only'.
 */
export type Visibility = "public" | "members_statewide" | "upasabha_only";

export type Gender = "male" | "female" | "other";
export type MarriageGender = "male" | "female";
export type MarriageInterestStatus = "pending" | "mutual" | "declined";
export type PoojariServiceType = "temple" | "home" | "both";
export type PaymentStatus = "created" | "paid" | "failed";

/* ────────────────────────────────────────────────────────────
 * Table row interfaces
 * ──────────────────────────────────────────────────────────── */

export interface Setting {
  key: string;
  value: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface Upasabha {
  id: string;
  name: string;
  name_ml: string | null;
  district: District;
  slug: string;
  status: UpasabhaStatus;
  president_name: string | null;
  phone: string | null;
  email: string | null;
  office_address: string | null;
  /** Login email for the upa_admin account. Not public-facing. */
  admin_email: string | null;
  fee_amount: number;
  subdomain_ready: boolean;
  approved_at: string | null;
  created_at: string;
}

export interface AdminUser {
  id: string;
  user_id: string | null;
  upasabha_id: string | null;
  role: AdminRole | null;
  name: string | null;
  phone: string | null;
  assigned_by: string | null;
  assigned_at: string;
  created_at: string;
}

export interface Family {
  id: string;
  user_id: string | null;
  upasabha_id: string | null;
  illam_name: string;
  head_name: string;
  gotra: string;
  village: string;
  address: string;
  pincode: string;
  status: FamilyStatus;
  is_duplicate_flagged: boolean;
  /** Opted in to appear in + browse the marriage portal. Default: false. */
  marriage_portal_opted_in: boolean;
  /** Opted in to browse job listings. Default: false. */
  job_board_opted_in: boolean;
  joined_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  family_id: string;
  upasabha_id: string | null;
  member_id: string | null;
  name: string;
  name_ml: string | null;
  dob: string | null;
  gender: Gender | null;
  phone: string | null;
  email: string | null;
  qualification: string | null;
  profession: string | null;
  is_head: boolean;
  photo_url: string | null;
  /** Master WhatsApp opt-in for all notifications. */
  whatsapp_opted_in: boolean;
  /** Receive WhatsApp alerts for matched job postings. */
  job_notification_opted_in: boolean;
  /** Whether the member wants to see job listings on their dashboard. */
  job_search_active: boolean;
  /** Opt in to receive a daily WhatsApp digest summary. */
  daily_digest_opted_in: boolean;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
}

export interface TransferLog {
  id: string;
  family_id: string;
  from_upasabha_id: string | null;
  to_upasabha_id: string | null;
  reason: string | null;
  status: TransferStatus;
  initiated_by: string | null;
  accepted_by: string | null;
  transferred_at: string | null;
  created_at: string;
}

export interface News {
  id: string;
  upasabha_id: string | null;
  title: string;
  title_ml: string | null;
  body: string;
  body_ml: string | null;
  image_url: string | null;
  visibility: Visibility;
  is_published: boolean;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface EventItem {
  id: string;
  upasabha_id: string | null;
  title: string;
  title_ml: string | null;
  description: string | null;
  date: string;
  time: string | null;
  venue: string | null;
  visibility: Visibility;
  /** UI label: "Registration Required". DB column stays as requires_rsvp. */
  requires_rsvp: boolean;
  max_attendees: number | null;
  image_url: string | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
}

export interface EventRsvp {
  id: string;
  event_id: string;
  family_id: string;
  attendee_count: number;
  status: "pending" | "approved" | "rejected";
  is_archived: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  upasabha_id: string | null;
  title: string;
  body: string;
  target: "all_members" | "opted_in_only";
  channel: "whatsapp" | "both";
  scheduled_at: string | null;
  sent_at: string | null;
  status: "scheduled" | "sent" | "failed" | "cancelled";
  created_by: string | null;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  upasabha_id: string | null;
  caption: string | null;
  image_url: string;
  event_name: string | null;
  taken_at: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface JobListing {
  id: string;
  upasabha_id: string | null;
  title: string;
  company: string | null;
  location: string | null;
  qualification_req: string | null;
  description: string | null;
  contact: string | null;
  is_published: boolean;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface MarriageListing {
  id: string;
  family_id: string | null;
  upasabha_id: string | null;
  gender: MarriageGender | null;
  dob: string | null;
  gotra: string | null;
  qualification: string | null;
  profession: string | null;
  about: string | null;
  photo_url: string | null;
  is_active: boolean;
  self_post_allowed: boolean;
  time_of_birth: string | null;
  place_of_birth: string | null;
  birth_nakshatra: string | null;
  partner_expectation: string | null;
  father_name: string | null;
  father_profession: string | null;
  mother_name: string | null;
  mother_illam: string | null;
  siblings: Array<{ name: string; gender: string; married: boolean }>;
  jataka_url: string | null;
  is_visible_to_all: boolean;
  created_at: string;
}

export interface MarriageInterest {
  id: string;
  from_family_id: string | null;
  to_listing_id: string | null;
  status: MarriageInterestStatus;
  created_at: string;
}

export interface Scholarship {
  id: string;
  upasabha_id: string | null;
  honoree_name: string;
  achievement: string;
  course: string | null;
  institution: string | null;
  photo_url: string | null;
  upasabha_message: string | null;
  /** Optional: filter WhatsApp recipients by qualification keyword. */
  target_qualification: string | null;
  /** Optional: minimum age for scholarship eligibility (for WhatsApp matching). */
  min_age: number | null;
  /** Optional: maximum age for scholarship eligibility (for WhatsApp matching). */
  max_age: number | null;
  is_published: boolean;
  published_at: string;
  created_by: string | null;
  created_at: string;
}

export interface PoojariListing {
  id: string;
  upasabha_id: string | null;
  name: string;
  specialisation: string | null;
  service_type: PoojariServiceType | null;
  phone: string | null;
  availability: string | null;
  is_public: boolean;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  family_id: string | null;
  upasabha_id: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  description: string | null;
  year: number | null;
  created_at: string;
}

/* ────────────────────────────────────────────────────────────
 * Composite / API shapes
 * ──────────────────────────────────────────────────────────── */

/** A news/event row joined with its originating upasabha (name + district). */
export interface WithUpasabha {
  upasabha: Pick<Upasabha, "id" | "name" | "name_ml" | "district" | "slug"> | null;
}

export type NewsWithUpasabha  = News & WithUpasabha;
export type EventWithUpasabha = EventItem & WithUpasabha;
export type JobWithUpasabha   = JobListing & WithUpasabha;

/** Response shape of GET /api/state/feed. */
export interface StateFeed {
  news:   NewsWithUpasabha[];
  events: EventWithUpasabha[];
  jobs:   JobWithUpasabha[];
}

/** Generic JSON envelope used by the API routes. */
export type ApiResult<T = unknown> =
  | { ok: true;  data: T }
  | { ok: false; error: string };

/** Human-readable label for each Visibility value. */
export const VISIBILITY_LABELS: Record<Visibility, string> = {
  public:            "Public (visible on website, no login needed)",
  members_statewide: "All members statewide (any upasabha, login required)",
  upasabha_only:     "Our upasabha members only",
};
