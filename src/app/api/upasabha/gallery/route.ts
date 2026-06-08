import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

const schema = z.object({
  image_url:  z.string().url(),
  caption:    z.string().trim().max(300).nullable().optional(),
  event_name: z.string().trim().max(200).nullable().optional(),
  taken_at:   z.string().nullable().optional(),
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

  const admin = supabaseAdmin();
  const { data, error } = await admin.from("gallery_items").insert({
    upasabha_id:  adminRow.upasabha_id,
    image_url:    parsed.data.image_url,
    caption:      parsed.data.caption ?? null,
    event_name:   parsed.data.event_name ?? null,
    taken_at:     parsed.data.taken_at ?? null,
    uploaded_by:  user.id,
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const adminRow = await getAdminUpasabha(user.id);
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const admin = supabaseAdmin();
  await admin.from("gallery_items").delete().eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  return NextResponse.json({ ok: true });
}
