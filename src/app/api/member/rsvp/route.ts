import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { event_id, family_id, attendee_count = 1 } = body ?? {};
  if (!event_id || !family_id) return NextResponse.json({ error: "event_id and family_id required" }, { status: 400 });

  const admin = supabaseAdmin();

  // Verify the family belongs to this user
  const { data: family } = await admin.from("families").select("id").eq("id", family_id).eq("user_id", user.id).maybeSingle();
  if (!family) return NextResponse.json({ error: "Family not found" }, { status: 404 });

  const { data, error } = await admin.from("event_rsvps").insert({
    event_id,
    family_id,
    attendee_count: Math.max(1, Number(attendee_count)),
    status: "pending",
    is_archived: false,
  }).select("id").single();

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Already registered for this event" }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();

  // Verify ownership via family
  const { data: rsvp } = await admin.from("event_rsvps").select("family_id").eq("id", id).maybeSingle();
  if (!rsvp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: family } = await admin.from("families").select("id").eq("id", rsvp.family_id).eq("user_id", user.id).maybeSingle();
  if (!family) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await admin.from("event_rsvps").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
