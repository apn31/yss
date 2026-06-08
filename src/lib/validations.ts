import { z } from "zod";
import { DISTRICTS, type District } from "@/types";

/**
 * Zod schemas for every form in the platform. Each is used on BOTH the client
 * (react-hook-form via @hookform/resolvers) and the server (API route parsing),
 * so validation logic lives in exactly one place.
 */

/* ── Reusable primitives ───────────────────────────────────── */

export const districtSchema = z.enum(
  DISTRICTS as unknown as [District, ...District[]],
);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address");

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");

export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code");

const optionalText = (max = 500) =>
  z.string().trim().max(max).optional().or(z.literal(""));

const optionalEmail = z
  .string()
  .trim()
  .email("Enter a valid email")
  .optional()
  .or(z.literal(""));

/* ── Auth ──────────────────────────────────────────────────── */

export const loginRequestSchema = z.object({
  email: emailSchema,
});
export type LoginRequestInput = z.infer<typeof loginRequestSchema>;

export const otpVerifySchema = z.object({
  email: emailSchema,
  token: otpSchema,
});
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;

/* ── Upasabha registration ─────────────────────────────────── */

export const upasabhaRegisterSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Upasabha name must be at least 3 characters")
      .max(120, "Name is too long"),
    name_ml: optionalText(120),
    district: districtSchema,
    president_name: z
      .string()
      .trim()
      .min(2, "President name is required")
      .max(120, "Name is too long"),
    phone: phoneSchema,
    email: optionalEmail,
    office_address: optionalText(500),
    admin_email: z.string().trim().email("Enter a valid admin portal email"),
    admin_password: z
      .string()
      .min(8, "Admin password must be at least 8 characters"),
    confirm_password: z.string().min(1, "Please confirm the password"),
  })
  .refine((d) => d.admin_password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });
export type UpasabhaRegisterInput = z.infer<typeof upasabhaRegisterSchema>;

/* ── Family + member registration ──────────────────────────── */

export const familyRegisterSchema = z.object({
  upasabha_id: z.string().uuid("Select a valid upasabha"),
  illam_name: z.string().trim().min(2, "Illam name is required").max(120),
  head_name: z.string().trim().min(2, "Head of family name is required").max(120),
  gotra: z.string().trim().min(2, "Gotra is required").max(80),
  village: z.string().trim().min(2, "Village is required").max(120),
  address: z.string().trim().min(5, "Address is required").max(500),
  pincode: pincodeSchema,
  /** Opt in to appear in and browse the marriage portal. */
  marriage_portal_opted_in: z.boolean(),
  /** Opt in to see job listings in the dashboard. */
  job_board_opted_in: z.boolean(),
});
export type FamilyRegisterInput = z.infer<typeof familyRegisterSchema>;

export const memberSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  name_ml: optionalText(120),
  dob: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker")
    .optional()
    .or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional(),
  phone: phoneSchema.optional().or(z.literal("")),
  email: optionalEmail,
  qualification: optionalText(160),
  profession: optionalText(160),
  is_head: z.boolean().optional(),
  whatsapp_opted_in: z.boolean().optional(),
});
export type MemberInput = z.infer<typeof memberSchema>;

/* ── Notification preferences (member profile update) ─────── */

export const memberPrefsSchema = z.object({
  whatsapp_opted_in:        z.boolean(),
  job_notification_opted_in: z.boolean(),
  job_search_active:         z.boolean(),
  daily_digest_opted_in:     z.boolean(),
});
export type MemberPrefsInput = z.infer<typeof memberPrefsSchema>;

export const familyPrefsSchema = z.object({
  marriage_portal_opted_in: z.boolean(),
  job_board_opted_in:       z.boolean(),
});
export type FamilyPrefsInput = z.infer<typeof familyPrefsSchema>;

/* ── Content: news / events / jobs ─────────────────────────── */

/**
 * Visibility values after migration 006:
 *   'public'            – anyone, no login
 *   'members_statewide' – any approved member (state admin only can set this)
 *   'upasabha_only'     – own upasabha members only
 *
 * Upasabha admin form only offers 'public' and 'upasabha_only'.
 * State admin can set 'members_statewide' via service role.
 */
export const visibilitySchema = z.enum(["public", "members_statewide", "upasabha_only"]);

export const newsSchema = z.object({
  title:       z.string().trim().min(3, "Title is required").max(200),
  title_ml:    optionalText(200),
  body:        z.string().trim().min(10, "Write at least a short body").max(8000),
  body_ml:     optionalText(8000),
  image_url:   optionalText(500),
  visibility:  z.enum(["public", "upasabha_only"]).default("upasabha_only"),
  is_published: z.boolean().optional(),
});
export type NewsInput = z.infer<typeof newsSchema>;

export const eventSchema = z.object({
  title:       z.string().trim().min(3, "Title is required").max(200),
  title_ml:    optionalText(200),
  description: optionalText(4000),
  date:        z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Pick a time")
    .optional()
    .or(z.literal("")),
  venue:         optionalText(200),
  visibility:    z.enum(["public", "upasabha_only"]).default("upasabha_only"),
  /** UI label: "Registration Required". Column name kept for DB compatibility. */
  requires_rsvp: z.boolean().optional(),
  max_attendees: z.coerce.number().int().positive().optional(),
  image_url:     optionalText(500),
  is_published:  z.boolean().optional(),
});
export type EventInput = z.infer<typeof eventSchema>;

export const jobSchema = z.object({
  title:             z.string().trim().min(3, "Job title is required").max(200),
  company:           optionalText(160),
  location:          optionalText(160),
  qualification_req: optionalText(200),
  description:       optionalText(4000),
  contact:           optionalText(160),
  expires_at: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick an expiry date")
    .optional()
    .or(z.literal("")),
  is_published: z.boolean().optional(),
});
export type JobInput = z.infer<typeof jobSchema>;

/* ── Services: marriage / poojari / scholarship ────────────── */

export const marriageListingSchema = z.object({
  gender: z.enum(["male", "female"]),
  dob: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date of birth")
    .optional()
    .or(z.literal("")),
  gotra:         optionalText(80),
  qualification: optionalText(160),
  profession:    optionalText(160),
  about:         optionalText(2000),
  photo_url:     optionalText(500),
  is_active:     z.boolean().optional(),
});
export type MarriageListingInput = z.infer<typeof marriageListingSchema>;

export const poojariSchema = z.object({
  name:           z.string().trim().min(2, "Name is required").max(120),
  specialisation: optionalText(200),
  service_type:   z.enum(["temple", "home", "both"]).optional(),
  phone:          phoneSchema.optional().or(z.literal("")),
  availability:   optionalText(200),
  is_public:      z.boolean().optional(),
  is_active:      z.boolean().optional(),
});
export type PoojariInput = z.infer<typeof poojariSchema>;

export const scholarshipSchema = z.object({
  honoree_name:          z.string().trim().min(2, "Honoree name is required").max(120),
  achievement:           z.string().trim().min(2, "Achievement is required").max(300),
  course:                optionalText(160),
  institution:           optionalText(200),
  photo_url:             optionalText(500),
  upasabha_message:      optionalText(1000),
  /** Keyword to match against members' qualification for WhatsApp alerts. */
  target_qualification:  optionalText(160),
  /** Minimum age for targeted WhatsApp notification. */
  min_age:               z.coerce.number().int().positive().optional(),
  /** Maximum age for targeted WhatsApp notification. */
  max_age:               z.coerce.number().int().positive().optional(),
  is_published:          z.boolean().optional(),
});
export type ScholarshipInput = z.infer<typeof scholarshipSchema>;

export const marriageListingExtendedSchema = z.object({
  gender:               z.enum(["male", "female"]),
  dob:                  z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date").optional().or(z.literal("")),
  gotra:                optionalText(80),
  qualification:        optionalText(160),
  profession:           optionalText(160),
  about:                optionalText(2000),
  photo_url:            optionalText(500),
  jataka_url:           optionalText(500),
  time_of_birth:        optionalText(10),
  place_of_birth:       optionalText(160),
  birth_nakshatra:      optionalText(80),
  partner_expectation:  optionalText(2000),
  father_name:          optionalText(120),
  father_profession:    optionalText(160),
  mother_name:          optionalText(120),
  mother_illam:         optionalText(120),
  siblings:             z.array(z.object({ name: z.string(), gender: z.string(), married: z.boolean() })).optional(),
  is_visible_to_all:    z.boolean().optional(),
  is_active:            z.boolean().optional(),
});
export type MarriageListingExtendedInput = z.infer<typeof marriageListingExtendedSchema>;

/* ── Transfers ─────────────────────────────────────────────── */

export const transferSchema = z.object({
  family_id:       z.string().uuid("Select a family"),
  to_upasabha_id:  z.string().uuid("Select the destination upasabha"),
  reason:          optionalText(500),
});
export type TransferInput = z.infer<typeof transferSchema>;
