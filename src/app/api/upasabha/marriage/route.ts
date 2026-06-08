import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { marriageListingSchema } from "@/lib/validations";

export async function GET() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const admin = supabaseAdmin();
  const { data } = await admin.from("marriage_listings").select("*, upasabha:upasabhas(name, district)").eq("is_active", true).order("created_at", { ascending: false });
  return NextResponse.json(data ?? []);
}

export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = marriageListingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  const admin = supabaseAdmin();
  const { data: family } = await admin.from("families").select("id, upasabha_id").eq("user_id", user.id).eq("status", "approved").maybeSingle();
  if (!family) return NextResponse.json({ error: "Approved family membership required" }, { status: 403 });
  const { data, error } = await admin.from("marriage_listings").insert({ ...parsed.data, family_id: family.id, upasabha_id: family.upasabha_id }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const { id, action, listing_id, ...rest } = body ?? {};
  const admin = supabaseAdmin();

  // Express interest
  if (action === "interest" && listing_id) {
    const { data: family } = await admin.from("families").select("id").eq("user_id", user.id).eq("status", "approved").maybeSingle();
    if (!family) return NextResponse.json({ error: "Approved membership required" }, { status: 403 });
    const { data: existing } = await admin.from("marriage_interests").select("id, status").eq("from_family_id", family.id).eq("to_listing_id", listing_id).maybeSingle();
    if (existing) {
      // Check if other party also expressed interest → mutual
      const { data: listing } = await admin.from("marriage_listings").select("family_id").eq("id", listing_id).single();
      const { data: reverse } = await admin.from("marriage_interests").select("id").eq("from_family_id", listing?.family_id ?? "").eq("to_listing_id", listing_id).maybeSingle();
      return NextResponse.json({ ok: true, already: true, status: existing.status });
    }
    await admin.from("marriage_interests").insert({ from_family_id: family.id, to_listing_id: listing_id, status: "pending" });
    return NextResponse.json({ ok: true });
  }

  // Toggle active
  if (id) {
    const { data: family } = await admin.from("families").select("id").eq("user_id", user.id).maybeSingle();
    if (!family) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await admin.from("marriage_listings").update(rest).eq("id", id).eq("family_id", family.id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
