import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { transferSchema } from "@/lib/validations";
import { sendWhatsApp } from "@/lib/whatsapp";

// POST — initiate a transfer (current upasabha admin)
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { family_id, to_upasabha_id, reason } = parsed.data;

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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

  const { data: family } = await admin
    .from("families")
    .select("id, upasabha_id, head_name, status")
    .eq("id", family_id)
    .maybeSingle();

  if (!family || family.upasabha_id !== adminRow.upasabha_id) {
    return NextResponse.json({ error: "Family not found or not in your upasabha" }, { status: 404 });
  }

  if (family.status !== "approved") {
    return NextResponse.json({ error: "Only approved families can be transferred" }, { status: 400 });
  }

  if (to_upasabha_id === family.upasabha_id) {
    return NextResponse.json({ error: "Cannot transfer to the same upasabha" }, { status: 400 });
  }

  // Check for an existing pending transfer for this family.
  const { data: existingTransfer } = await admin
    .from("transfer_log")
    .select("id")
    .eq("family_id", family_id)
    .eq("status", "pending")
    .maybeSingle();

  if (existingTransfer) {
    return NextResponse.json({ error: "A transfer is already pending for this family" }, { status: 409 });
  }

  const { data: transfer, error: transferErr } = await admin
    .from("transfer_log")
    .insert({
      family_id,
      from_upasabha_id: family.upasabha_id,
      to_upasabha_id,
      reason: reason ?? null,
      status: "pending",
      initiated_by: user.id,
    })
    .select("id")
    .single();

  if (transferErr || !transfer) {
    return NextResponse.json({ error: transferErr?.message ?? "Could not initiate transfer" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, transfer_id: transfer.id });
}

// PUT — accept or reject a transfer (destination upasabha admin)
const respondSchema = z.object({
  transfer_id: z.string().uuid(),
  action: z.enum(["accept", "reject"]),
});

export async function PUT(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = respondSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { transfer_id, action } = parsed.data;

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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

  const { data: transfer } = await admin
    .from("transfer_log")
    .select("id, family_id, to_upasabha_id, status")
    .eq("id", transfer_id)
    .maybeSingle();

  if (!transfer) {
    return NextResponse.json({ error: "Transfer not found" }, { status: 404 });
  }

  if (transfer.to_upasabha_id !== adminRow.upasabha_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (transfer.status !== "pending") {
    return NextResponse.json({ error: "Transfer is no longer pending" }, { status: 400 });
  }

  if (action === "reject") {
    await admin
      .from("transfer_log")
      .update({ status: "rejected", accepted_by: user.id })
      .eq("id", transfer_id);

    return NextResponse.json({ ok: true });
  }

  // Accept: move the family and all members to the new upasabha.
  await admin
    .from("families")
    .update({ upasabha_id: transfer.to_upasabha_id })
    .eq("id", transfer.family_id);

  await admin
    .from("members")
    .update({ upasabha_id: transfer.to_upasabha_id })
    .eq("family_id", transfer.family_id);

  await admin
    .from("transfer_log")
    .update({
      status: "accepted",
      accepted_by: user.id,
      transferred_at: new Date().toISOString(),
    })
    .eq("id", transfer_id);

  // WhatsApp notification to family head (best-effort — errors are non-fatal).
  try {
    const { data: headMember } = await admin
      .from("members")
      .select("name, phone")
      .eq("family_id", transfer.family_id)
      .eq("is_head", true)
      .maybeSingle();

    const { data: toUpa } = await admin
      .from("upasabhas")
      .select("name")
      .eq("id", transfer.to_upasabha_id)
      .single();

    if (headMember?.phone && toUpa) {
      await sendWhatsApp(
        headMember.phone,
        `Dear ${headMember.name}, your family has been successfully transferred to *${toUpa.name}*. Welcome! — Yogakshema Sabha`,
      );
    }
  } catch {
    // Non-fatal
  }

  return NextResponse.json({ ok: true });
}
