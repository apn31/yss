import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { sendWhatsAppBulk } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/jobs/publish
 * Publishes a job listing and sends WhatsApp alerts to qualification-matched,
 * opted-in members.
 *
 * Body: { job_id: string }
 * Auth: upa_admin of the upasabha that owns the job.
 */
export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const body = await req.json().catch(() => null) as { job_id?: string } | null;
  if (!body?.job_id) {
    return NextResponse.json({ error: "Missing job_id" }, { status: 400 });
  }

  const admin = supabaseAdmin();

  // Verify upa_admin
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha_id, upasabha:upasabhas(name)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow || adminRow.role !== "upa_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Load the job, confirm ownership
  const { data: job, error: jobErr } = await admin
    .from("job_listings")
    .select("*")
    .eq("id", body.job_id)
    .eq("upasabha_id", adminRow.upasabha_id)
    .maybeSingle();

  if (jobErr || !job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Mark as published
  const { error: updateErr } = await admin
    .from("job_listings")
    .update({ is_published: true })
    .eq("id", body.job_id);

  if (updateErr) {
    return NextResponse.json({ error: "Could not publish job" }, { status: 500 });
  }

  // ── WhatsApp matching ────────────────────────────────────────────────────
  // Find members who:
  //   1. Have whatsapp_opted_in = true (master opt-in)
  //   2. Have job_notification_opted_in = true (job-specific opt-in)
  //   3. Their qualification matches the job's requirement (or job has no requirement)
  //   4. Are approved members
  let membersQuery = admin
    .from("members")
    .select("phone, name, qualification")
    .eq("whatsapp_opted_in", true)
    .eq("job_notification_opted_in", true)
    .eq("status", "approved")
    .not("phone", "is", null);

  if (job.qualification_req) {
    membersQuery = membersQuery.ilike("qualification", `%${job.qualification_req}%`);
  }

  const { data: recipients } = await membersQuery;

  let whatsappSent = 0;
  if (recipients && recipients.length > 0) {
    const phones = recipients.map((m) => m.phone as string).filter(Boolean);
    const upasabhaName = (adminRow.upasabha as { name?: string } | null)?.name ?? "Yogakshema Sabha";

    const msg =
      `💼 *Job Opportunity — ${upasabhaName}*\n\n` +
      `*${job.title}*\n` +
      (job.company ? `Company: ${job.company}\n` : "") +
      (job.location ? `Location: ${job.location}\n` : "") +
      (job.qualification_req ? `Qualification: ${job.qualification_req}\n` : "") +
      (job.contact ? `Contact: ${job.contact}\n` : "") +
      (job.expires_at ? `Apply before: ${job.expires_at}\n` : "") +
      `\n— Yogakshema Sabha`;

    const results = await sendWhatsAppBulk(phones, msg);
    whatsappSent = results.filter((r) => r.success).length;
  }

  return NextResponse.json({
    ok: true,
    whatsapp_sent: whatsappSent,
    recipients_matched: recipients?.length ?? 0,
  });
}
