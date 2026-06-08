import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { familyRegisterSchema, memberSchema } from "@/lib/validations";
import { DISTRICT_CODES } from "@/types";

const bodySchema = z.object({
  user_id: z.string().uuid().optional(),
  family: familyRegisterSchema,
  members: z.array(memberSchema).min(1, "At least one member is required"),
  admin_mode: z.boolean().optional(),
});

/** Sanitise a string for use inside a password — strip spaces, limit length. */
function toPasswordPart(value: string): string {
  return value.trim().replace(/\s+/g, "").slice(0, 20);
}

/**
 * Build a deterministic login email when the head member has no real email.
 * Format: <10-digit-phone>@yss.local  — valid enough for Supabase Auth.
 */
function buildFallbackEmail(phone: string): string {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return `${digits}@yss.local`;
}

/**
 * Build the auto-generated password.
 * Format: HeadName@PhoneNumber  e.g. "Rajan@9876543210"
 * Falls back to "YSS@" + phone if name is empty.
 */
function buildAutoPassword(headName: string, phone: string): string {
  const namePart = toPasswordPart(headName) || "Member";
  const phonePart = phone.replace(/\D/g, "").slice(-10);
  return `${namePart}@${phonePart}`;
}

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { family, members, admin_mode } = parsed.data;
  const admin = supabaseAdmin();

  // Verify upasabha exists and is accepting registrations
  const { data: upa, error: upaErr } = await admin
    .from("upasabhas").select("id, district, status")
    .eq("id", family.upasabha_id).in("status", ["approved", "active"]).maybeSingle();

  if (upaErr || !upa) return NextResponse.json({ error: "Upasabha not found or not accepting registrations" }, { status: 400 });

  // Verify admin_mode caller is actually a upa_admin for this upasabha
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  let isVerifiedAdmin = false;
  if (admin_mode && user) {
    const { data: adminRow } = await admin.from("admin_users")
      .select("role, upasabha_id").eq("user_id", user.id).maybeSingle();
    isVerifiedAdmin = adminRow?.role === "upa_admin" && adminRow?.upasabha_id === family.upasabha_id;
  }

  // ── For admin-mode: create a Supabase Auth user for the family ──────────
  // The head member's phone is the OTP login identifier.
  // Email login uses head's email (or phone@yss.local) + auto-password.
  let familyUserId: string | null = user?.id ?? parsed.data.user_id ?? null;
  let loginCredentials: { email: string; password: string; phone: string } | null = null;

  if (isVerifiedAdmin) {
    const headMember = members.find((m) => m.is_head) ?? members[0];
    const headPhone = headMember?.phone ?? "";
    const headEmail = headMember?.email?.trim() || buildFallbackEmail(headPhone);
    const autoPassword = buildAutoPassword(family.head_name, headPhone);

    if (!headPhone) {
      return NextResponse.json(
        { error: "Head member's phone number is required to create a login account." },
        { status: 400 },
      );
    }

    // Create Supabase Auth user — email_confirm:true so they can log in immediately
    const { data: authData, error: authErr } = await admin.auth.admin.createUser({
      email: headEmail,
      password: autoPassword,
      phone: `+91${headPhone.replace(/\D/g, "").slice(-10)}`,
      email_confirm: true,
      phone_confirm: true,
      user_metadata: {
        full_name: family.head_name,
        illam_name: family.illam_name,
      },
    });

    if (authErr || !authData.user) {
      // If the email already exists (duplicate registration), surface a clear message
      if (authErr?.message?.toLowerCase().includes("already")) {
        return NextResponse.json(
          { error: `An account already exists for ${headEmail}. Check for duplicate registration.` },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: authErr?.message ?? "Could not create login account for this family." },
        { status: 500 },
      );
    }

    familyUserId = authData.user.id;
    loginCredentials = { email: headEmail, password: autoPassword, phone: headPhone };
  }

  const familyStatus = isVerifiedAdmin ? "approved" : "pending";

  // Soft duplicate check
  const { data: existing } = await admin.from("families").select("id")
    .eq("status", "approved").ilike("illam_name", family.illam_name)
    .ilike("village", family.village).ilike("head_name", family.head_name).maybeSingle();

  const { data: newFamily, error: familyErr } = await admin.from("families").insert({
    user_id: familyUserId,
    upasabha_id: family.upasabha_id,
    illam_name: family.illam_name,
    head_name: family.head_name,
    gotra: family.gotra,
    village: family.village,
    address: family.address,
    pincode: family.pincode,
    status: familyStatus,
    is_duplicate_flagged: !isVerifiedAdmin && !!existing,
  }).select("id").single();

  if (familyErr || !newFamily) {
    // Roll back the auth user if family insert failed
    if (familyUserId && isVerifiedAdmin) {
      await admin.auth.admin.deleteUser(familyUserId);
    }
    return NextResponse.json({ error: familyErr?.message ?? "Could not create family record" }, { status: 500 });
  }

  // Generate member IDs immediately if admin-approved
  let baseSeq = 0;
  let districtCode = "YKS";
  const year = new Date().getFullYear();

  if (isVerifiedAdmin) {
    const { count } = await admin.from("members").select("id", { count: "exact", head: true })
      .eq("upasabha_id", family.upasabha_id).eq("status", "approved");
    baseSeq = (count ?? 0) + 1;
    districtCode = (upa.district ? DISTRICT_CODES[upa.district as keyof typeof DISTRICT_CODES] : null) ?? "YKS";
  }

  const memberRows = members.map((m, i) => ({
    family_id: newFamily.id,
    upasabha_id: family.upasabha_id,
    name: m.name,
    name_ml: m.name_ml ?? null,
    dob: m.dob ?? null,
    gender: m.gender ?? null,
    phone: m.phone ?? null,
    email: m.email ?? null,
    qualification: m.qualification ?? null,
    profession: m.profession ?? null,
    is_head: m.is_head !== undefined ? m.is_head : i === 0,
    whatsapp_opted_in: m.whatsapp_opted_in ?? true,
    status: isVerifiedAdmin ? "approved" as const : "pending" as const,
    ...(isVerifiedAdmin ? { member_id: `YKS-${districtCode}-${year}-${String(baseSeq + i).padStart(4, "0")}` } : {}),
  }));

  const { data: createdMembers, error: membersErr } = await admin.from("members").insert(memberRows).select("id");

  if (membersErr) {
    // Roll back family and auth user
    await admin.from("families").delete().eq("id", newFamily.id);
    if (familyUserId && isVerifiedAdmin) await admin.auth.admin.deleteUser(familyUserId);
    return NextResponse.json({ error: membersErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    family_id: newFamily.id,
    member_count: createdMembers?.length ?? 0,
    is_duplicate_flagged: !isVerifiedAdmin && !!existing,
    auto_approved: isVerifiedAdmin,
    // Returned only in admin_mode — show to admin so they can share with family
    login_credentials: loginCredentials,
  });
}
