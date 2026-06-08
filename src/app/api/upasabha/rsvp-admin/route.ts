import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

const schema = z.object({
  rsvp_id: z.string().uuid(),
  action:  z.enum(["approve", "remove"]),
});

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("role, upasabha_id").eq("user_id", user.id).maybeSingle();
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { rsvp_id, action } = parsed.data;

  // Verify the RSVP belongs to an event in this admin's upasabha
  const { data: rsvp } = await admin.from("event_rsvps")
    .select("id, event:events(upasabha_id)")
    .eq("id", rsvp_id).maybeSingle();

  const eventUpaId = (rsvp?.event as { upasabha_id?: string } | null)?.upasabha_id;
  if (!rsvp || eventUpaId !== adminRow.upasabha_id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (action === "approve") {
    await admin.from("event_rsvps").update({ status: "approved" }).eq("id", rsvp_id);
  } else {
    await admin.from("event_rsvps").update({ status: "cancelled", is_archived: true }).eq("id", rsvp_id);
  }

  return NextResponse.json({ ok: true });
}
