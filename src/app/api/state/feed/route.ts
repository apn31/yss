import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type {
  StateFeed,
  NewsWithUpasabha,
  EventWithUpasabha,
  JobWithUpasabha,
} from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPASABHA_SELECT = "id, name, name_ml, district, slug";
const EMPTY: StateFeed = { news: [], events: [], jobs: [] };

/**
 * GET /api/state/feed — aggregated, publicly-visible content from every
 * upasabha: general published news, upcoming general published events, and
 * live job listings. Uses the service-role client so the public site can read
 * this curated view without each visitor being a logged-in member.
 *
 * Always returns 200 with arrays (empty on error) so the public pages degrade
 * gracefully into their empty states.
 */
export async function GET() {
  try {
    const admin = supabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);

    const [newsRes, eventsRes, jobsRes] = await Promise.all([
      admin
        .from("news")
        .select(`*, upasabha:upasabhas(${UPASABHA_SELECT})`)
        .eq("visibility", "public")
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .limit(20),
      admin
        .from("events")
        .select(`*, upasabha:upasabhas(${UPASABHA_SELECT})`)
        .eq("visibility", "public")
        .eq("is_published", true)
        .gte("date", today)
        .order("date", { ascending: true })
        .limit(20),
      admin
        .from("job_listings")
        .select(`*, upasabha:upasabhas(${UPASABHA_SELECT})`)
        .eq("is_published", true)
        .or(`expires_at.is.null,expires_at.gte.${today}`)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    const feed: StateFeed = {
      news: (newsRes.data as NewsWithUpasabha[] | null) ?? [],
      events: (eventsRes.data as EventWithUpasabha[] | null) ?? [],
      jobs: (jobsRes.data as JobWithUpasabha[] | null) ?? [],
    };

    return NextResponse.json(feed);
  } catch {
    return NextResponse.json(EMPTY);
  }
}
