import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { jobSchema } from "@/lib/validations";
import { sendWhatsApp } from "@/lib/whatsapp";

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
  const parsed = jobSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const admin = supabaseAdmin();
  const { data, error } = await admin.from("job_listings").insert({
    ...parsed.data,
    upasabha_id: adminRow.upasabha_id,
    created_by: user.id,
  }).select("id, title, qualification_req, is_published").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // WhatsApp alerts on publish
  if (data.is_published && data.qualification_req) {
    try {
      const { data: matches } = await admin.from("members")
        .select("name, phone")
        .ilike("qualification", `%${data.qualification_req}%`)
        .eq("whatsapp_opted_in", true)
        .eq("status", "approved")
        .limit(100);

      if (matches?.length) {
        await Promise.allSettled(matches.map((m) =>
          m.phone ? sendWhatsApp(m.phone, `Dear ${m.name}, a new job matching your qualification has been posted: *${data.title}*. Check the Yogakshema Sabha portal for details.`) : Promise.resolve()
        ));
      }
    } catch { /* non-fatal */ }
  }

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
  const parsed = jobSchema.partial().safeParse(rest);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  const admin = supabaseAdmin();
  await admin.from("job_listings").update(parsed.data).eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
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
  await admin.from("job_listings").delete().eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  return NextResponse.json({ ok: true });
}
