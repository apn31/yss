import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

const familyPrefsBody = z.object({
  type:      z.literal("family"),
  family_id: z.string().uuid(),
  prefs: z.object({
    marriage_portal_opted_in: z.boolean(),
    job_board_opted_in:       z.boolean(),
  }),
});

const memberPrefsBody = z.object({
  type:      z.literal("member"),
  member_id: z.string().uuid(),
  prefs: z.object({
    whatsapp_opted_in:        z.boolean(),
    job_notification_opted_in: z.boolean(),
    job_search_active:         z.boolean(),
    daily_digest_opted_in:     z.boolean(),
  }),
});

const bodySchema = z.union([familyPrefsBody, memberPrefsBody]);

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const raw = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const admin = supabaseAdmin();

  if (parsed.data.type === "family") {
    // Verify the family belongs to the current user
    const { data: fam } = await admin
      .from("families")
      .select("id, user_id")
      .eq("id", parsed.data.family_id)
      .maybeSingle();

    if (!fam || fam.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await admin
      .from("families")
      .update(parsed.data.prefs)
      .eq("id", parsed.data.family_id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // member type
  // Verify the member's family belongs to the current user
  const { data: member } = await admin
    .from("members")
    .select("id, family:families(user_id)")
    .eq("id", parsed.data.member_id)
    .maybeSingle();

  const familyUserId = (member?.family as { user_id?: string } | null)?.user_id;
  if (!member || familyUserId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await admin
    .from("members")
    .update(parsed.data.prefs)
    .eq("id", parsed.data.member_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
