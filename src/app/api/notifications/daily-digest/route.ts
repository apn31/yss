import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendWhatsAppBulk } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/notifications/daily-digest
 *
 * Called by Vercel Cron at 2:30 AM UTC (8:00 AM IST) daily.
 * Sends a WhatsApp digest of everything published in the last 24 hours
 * to members who have opted in (daily_digest_opted_in = true AND whatsapp_opted_in = true).
 *
 * Security: requires CRON_SECRET header to match the env variable.
 * Set CRON_SECRET in your Vercel environment variables.
 */
export async function POST(req: Request) {
  // Verify this is coming from the cron scheduler
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = supabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // ── Gather content published in the last 24 hours ─────────────────────
  const [newsRes, eventsRes, jobsRes, marriageRes, scholarshipsRes] = await Promise.all([
    admin.from("news").select("title, upasabha_id").eq("is_published", true).gte("published_at", since),
    admin.from("events").select("title, date, upasabha_id").eq("is_published", true).gte("created_at", since),
    admin.from("job_listings").select("title, company, upasabha_id").eq("is_published", true).gte("created_at", since),
    admin.from("marriage_listings").select("id").eq("is_active", true).gte("created_at", since),
    admin.from("scholarships").select("student_name, achievement").eq("is_published", true).gte("published_at", since),
  ]);

  const newsItems      = newsRes.data ?? [];
  const eventItems     = eventsRes.data ?? [];
  const jobItems       = jobsRes.data ?? [];
  const marriageItems  = marriageRes.data ?? [];
  const scholarItems   = scholarshipsRes.data ?? [];

  const totalItems =
    newsItems.length + eventItems.length + jobItems.length +
    marriageItems.length + scholarItems.length;

  // Nothing to report — skip sending
  if (totalItems === 0) {
    return NextResponse.json({ ok: true, skipped: true, reason: "No new content in last 24 hours" });
  }

  // ── Build message body ────────────────────────────────────────────────
  const lines: string[] = ["*Yogakshema Sabha — Daily Update* 🪔", ""];

  if (newsItems.length > 0) {
    lines.push(`📰 *${newsItems.length} News Post${newsItems.length > 1 ? "s" : ""}*`);
    newsItems.slice(0, 3).forEach((n) => lines.push(`  • ${n.title}`));
    if (newsItems.length > 3) lines.push(`  …and ${newsItems.length - 3} more`);
    lines.push("");
  }

  if (eventItems.length > 0) {
    lines.push(`📅 *${eventItems.length} New Event${eventItems.length > 1 ? "s" : ""}*`);
    eventItems.slice(0, 3).forEach((e) => lines.push(`  • ${e.title} (${e.date})`));
    lines.push("");
  }

  if (jobItems.length > 0) {
    lines.push(`💼 *${jobItems.length} Job Listing${jobItems.length > 1 ? "s" : ""}*`);
    jobItems.slice(0, 3).forEach((j) => lines.push(`  • ${j.title}${j.company ? ` at ${j.company}` : ""}`));
    if (jobItems.length > 3) lines.push(`  …and ${jobItems.length - 3} more`);
    lines.push("");
  }

  if (marriageItems.length > 0) {
    lines.push(`💍 *${marriageItems.length} New Marriage Profile${marriageItems.length > 1 ? "s" : ""}*`);
    lines.push("");
  }

  if (scholarItems.length > 0) {
    lines.push(`🎓 *${scholarItems.length} Scholarship Announcement${scholarItems.length > 1 ? "s" : ""}*`);
    scholarItems.slice(0, 2).forEach((s) => lines.push(`  • ${s.student_name}: ${s.achievement}`));
    lines.push("");
  }

  lines.push("Log in to see full details: yogakshema.org");
  const message = lines.join("\n");

  // ── Find opted-in members ─────────────────────────────────────────────
  const { data: recipients } = await admin
    .from("members")
    .select("phone")
    .eq("whatsapp_opted_in", true)
    .eq("daily_digest_opted_in", true)
    .eq("status", "approved")
    .not("phone", "is", null);

  if (!recipients || recipients.length === 0) {
    return NextResponse.json({ ok: true, skipped: true, reason: "No opted-in recipients" });
  }

  const phones = recipients.map((m) => m.phone as string).filter(Boolean);
  const results = await sendWhatsAppBulk(phones, message);

  const sent   = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success && !r.skipped).length;

  console.log(`[daily-digest] Sent: ${sent}, Failed: ${failed}, Total content items: ${totalItems}`);

  return NextResponse.json({
    ok: true,
    sent,
    failed,
    total_recipients: phones.length,
    content_items: totalItems,
  });
}
