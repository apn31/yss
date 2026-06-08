import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { newsSchema } from "@/lib/validations";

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
  const parsed = newsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const admin = supabaseAdmin();
  const { data, error } = await admin.from("news").insert({
    ...parsed.data,
    upasabha_id: adminRow.upasabha_id,
    created_by: user.id,
    published_at: parsed.data.is_published ? new Date().toISOString() : null,
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const adminRow = await getAdminUpasabha(user.id);
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const { id, ...rest } = body ?? {};
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const parsed = newsSchema.partial().safeParse(rest);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const admin = supabaseAdmin();
  const updates = { ...parsed.data, ...(parsed.data.is_published !== undefined && parsed.data.is_published ? { published_at: new Date().toISOString() } : {}) };
  await admin.from("news").update(updates).eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  return NextResponse.json({ ok: true });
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
  await admin.from("news").delete().eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  return NextResponse.json({ ok: true });
}
