import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { z } from "zod";

const newsSchema = z.object({
  title:       z.string().trim().min(3).max(200),
  body:        z.string().trim().min(10).max(8000),
  image_url:   z.string().trim().max(500).optional().or(z.literal("")),
  visibility:  z.enum(["public", "members_statewide"]).default("members_statewide"),
  is_published: z.boolean().optional(),
});

/**
 * POST /api/state/news
 * State admin only. Posts news with visibility 'members_statewide' or 'public'.
 * These are the only two options available at state level — upasabha-only
 * visibility makes no sense for state-level posts.
 */
export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow || adminRow.role !== "state_admin" || adminRow.upasabha_id) {
    return NextResponse.json({ error: "Only the state admin can post state-wide news." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = newsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { data, error } = await admin.from("news").insert({
    ...parsed.data,
    upasabha_id: null, // state-level news has no upasabha
    created_by: user.id,
    published_at: parsed.data.is_published ? new Date().toISOString() : null,
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
