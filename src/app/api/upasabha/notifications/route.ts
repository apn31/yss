import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { sendWhatsAppBulk } from "@/lib/whatsapp";

const schema = z.object({
  title:            z.string().trim().min(1).max(200),
  body:             z.string().trim().min(1).max(1000),
  channel:          z.enum(["whatsapp", "in_app", "both"]),
  target:           z.enum(["all_members", "approved_only"]),
  scheduled_at:     z.string().nullable().optional(),
  send_immediately: z.boolean().optional(),
});

async function getAdminUpasabha(userId: string) {
  const admin = supabaseAdmin();
  const { data } = await admin.from("admin_users").select("role, upasabha_id").eq("user_id", userId).maybeSingle();
  return data;
}

export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const adminRow = await getAdminUpasabha(user.id);
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { title, body: msgBody, channel, target, scheduled_at, send_immediately } = parsed.data;
  const admin = supabaseAdmin();

  const isImmediate = send_immediately || !scheduled_at;

  // Insert the notification record
  const { data: notification, error: insertErr } = await admin.from("notifications").insert({
    upasabha_id:  adminRow.upasabha_id,
    title,
    body:         msgBody,
    channel,
    target,
    scheduled_at: isImmediate ? null : scheduled_at,
    status:       isImmediate ? "sent" : "scheduled",
    created_by:   user.id,
    sent_at:      isImmediate ? new Date().toISOString() : null,
  }).select("id").single();

  if (insertErr) return NextResponse.json({ error: insertErr.message }, { status: 500 });

  // If immediate and includes WhatsApp, send now
  if (isImmediate && (channel === "whatsapp" || channel === "both")) {
    // Check 24h spam prevention: count notifications sent in last 24h to this upasabha
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await admin.from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("upasabha_id", adminRow.upasabha_id)
      .eq("status", "sent")
      .gte("sent_at", since);

    if ((count ?? 0) > 5) {
      await admin.from("notifications").update({ status: "failed" }).eq("id", notification.id);
      return NextResponse.json({ error: "Rate limit: maximum 5 WhatsApp notifications per 24 hours" }, { status: 429 });
    }

    // Fetch opted-in members
    let query = admin.from("members").select("phone").eq("upasabha_id", adminRow.upasabha_id).eq("whatsapp_opted_in", true).not("phone", "is", null);
    if (target === "approved_only") query = query.eq("status", "approved");

    const { data: members } = await query;
    const phones = (members ?? []).map((m) => m.phone as string).filter(Boolean);

    if (phones.length > 0) {
      const fullMsg = `*${title}*\n\n${msgBody}`;
      sendWhatsAppBulk(phones, fullMsg).catch((e) =>
        console.error("[notifications] WhatsApp bulk send failed:", e),
      );
    }
  }

  return NextResponse.json({ ok: true, id: notification.id }, { status: 201 });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const upasabhaId = searchParams.get("upasabha_id");

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  let query = admin.from("notifications").select("*").order("created_at", { ascending: false });
  if (upasabhaId) query = query.eq("upasabha_id", upasabhaId);

  const { data } = await query.limit(50);
  return NextResponse.json(data ?? []);
}
