import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendWhatsAppBulk } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  // Vercel cron sends the CRON_SECRET as a bearer token
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = supabaseAdmin();
  const now = new Date().toISOString();

  // Fetch notifications scheduled for now (within the past 5 minutes and not yet sent)
  const { data: due } = await admin.from("notifications")
    .select("*")
    .eq("status", "scheduled")
    .not("scheduled_at", "is", null)
    .lte("scheduled_at", now)
    .gte("scheduled_at", new Date(Date.now() - 5 * 60 * 1000).toISOString());

  if (!due || due.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  let processed = 0;

  for (const notification of due) {
    const n = notification as Record<string, unknown>;
    try {
      const channel = n.channel as string;
      const target = n.target as string;
      const upasabhaId = n.upasabha_id as string;

      if (channel === "whatsapp" || channel === "both") {
        let query = admin.from("members").select("phone")
          .eq("upasabha_id", upasabhaId).eq("whatsapp_opted_in", true).not("phone", "is", null);
        if (target === "approved_only") query = query.eq("status", "approved");
        const { data: members } = await query;
        const phones = (members ?? []).map((m: Record<string, unknown>) => m.phone as string).filter(Boolean);

        if (phones.length > 0) {
          const fullMsg = `*${n.title}*\n\n${n.body}`;
          await sendWhatsAppBulk(phones, fullMsg);
        }
      }

      await admin.from("notifications").update({ status: "sent", sent_at: now }).eq("id", n.id as string);
      processed++;
    } catch (err) {
      console.error(`[cron] Failed to send notification ${n.id}:`, err);
      await admin.from("notifications").update({ status: "failed" }).eq("id", n.id as string);
    }
  }

  return NextResponse.json({ processed });
}
