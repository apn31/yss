import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { sendWhatsApp } from "@/lib/whatsapp";
import { DISTRICT_CODES } from "@/types";

const bodySchema = z.object({
  family_id: z.string().uuid(),
  action: z.enum(["approve", "reject", "reinstate"]),
  reason: z.string().optional(),
  send_whatsapp_warning: z.boolean().optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { family_id, action, reason, send_whatsapp_warning } = parsed.data;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow || adminRow.role !== "upa_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Load family + head member phone for WhatsApp
  const { data: family, error: familyErr } = await admin
    .from("families")
    .select("id, upasabha_id, status, head_name, illam_name")
    .eq("id", family_id)
    .maybeSingle();

  if (familyErr || !family) {
    return NextResponse.json({ error: "Family not found" }, { status: 404 });
  }
  if (family.upasabha_id !== adminRow.upasabha_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // ── REJECT ──────────────────────────────────────────────────────────────
  if (action === "reject") {
    // Optional WhatsApp warning to head of family
    if (send_whatsapp_warning) {
      const { data: headMember } = await admin
        .from("members")
        .select("phone, name")
        .eq("family_id", family_id)
        .eq("is_head", true)
        .maybeSingle();

      if (headMember?.phone) {
        const msg =
          `Dear ${headMember.name ?? "Member"},\n\n` +
          `We regret to inform you that the membership application of *${family.illam_name as string} illam* ` +
          `with Yogakshema Sabha has not been approved at this time.\n\n` +
          (reason ? `Reason: ${reason}\n\n` : "") +
          `Please contact your upasabha office for more information.\n\n` +
          `— Yogakshema Sabha`;
        sendWhatsApp(headMember.phone, msg).catch((e) =>
          console.error("[member approve] WhatsApp warning failed:", e),
        );
      }
    }

    await admin.from("families").update({ status: "rejected" }).eq("id", family_id);
    await admin.from("members").update({ status: "rejected" }).eq("family_id", family_id);
    return NextResponse.json({ ok: true });
  }

  // ── REINSTATE ───────────────────────────────────────────────────────────
  if (action === "reinstate") {
    await admin.from("families").update({ status: "pending" }).eq("id", family_id);
    await admin.from("members").update({ status: "pending" }).eq("family_id", family_id);
    return NextResponse.json({ ok: true });
  }

  // ── APPROVE ─────────────────────────────────────────────────────────────
  await admin.from("families").update({ status: "approved" }).eq("id", family_id);

  const { data: upasabha } = await admin
    .from("upasabhas")
    .select("district")
    .eq("id", family.upasabha_id)
    .single();

  const districtCode =
    (upasabha?.district ? DISTRICT_CODES[upasabha.district as keyof typeof DISTRICT_CODES] : null) ?? "YKS";
  const year = new Date().getFullYear();

  const { count } = await admin
    .from("members")
    .select("id", { count: "exact", head: true })
    .eq("upasabha_id", family.upasabha_id)
    .eq("status", "approved");

  const { data: pendingMembers } = await admin
    .from("members")
    .select("id")
    .eq("family_id", family_id)
    .eq("status", "pending");

  const baseSeq = (count ?? 0) + 1;
  await Promise.all(
    (pendingMembers ?? []).map((m, i) =>
      admin.from("members").update({
        status: "approved",
        member_id: `YKS-${districtCode}-${year}-${String(baseSeq + i).padStart(4, "0")}`,
      }).eq("id", m.id),
    ),
  );

  return NextResponse.json({ ok: true });
}
