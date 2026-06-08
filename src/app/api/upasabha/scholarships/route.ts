import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { scholarshipSchema } from "@/lib/validations";
import { sendWhatsAppBulk } from "@/lib/whatsapp";

async function getAdminUpasabha(userId: string) {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("admin_users")
    .select("role, upasabha_id, upasabha:upasabhas(name)")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const adminRow = await getAdminUpasabha(user.id);
  if (!adminRow || adminRow.role !== "upa_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = scholarshipSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const admin = supabaseAdmin();
  const { data, error } = await admin
    .from("scholarships")
    .insert({
      ...parsed.data,
      upasabha_id: adminRow.upasabha_id,
      created_by: user.id,
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // ── REQ 7: WhatsApp notification to qualified opted-in members ─────────
  if (parsed.data.is_published !== false) {
    const upasabhaName = (adminRow.upasabha as { name?: string } | null)?.name ?? "Yogakshema Sabha";

    // Build member query
    let membersQuery = admin
      .from("members")
      .select("phone, name")
      .eq("whatsapp_opted_in", true)
      .eq("status", "approved")
      .not("phone", "is", null);

    // Filter by qualification if specified
    if (parsed.data.target_qualification) {
      membersQuery = membersQuery.ilike("qualification", `%${parsed.data.target_qualification}%`);
    }

    // Filter by age if specified
    if (parsed.data.min_age || parsed.data.max_age) {
      const today = new Date();
      if (parsed.data.max_age) {
        const minDob = new Date(today.getFullYear() - parsed.data.max_age, today.getMonth(), today.getDate());
        membersQuery = membersQuery.gte("dob", minDob.toISOString().split("T")[0]);
      }
      if (parsed.data.min_age) {
        const maxDob = new Date(today.getFullYear() - parsed.data.min_age, today.getMonth(), today.getDate());
        membersQuery = membersQuery.lte("dob", maxDob.toISOString().split("T")[0]);
      }
    }

    const { data: recipients } = await membersQuery;

    if (recipients && recipients.length > 0) {
      const phones = recipients.map((m) => m.phone as string).filter(Boolean);

      const msg =
        `🎓 *Scholarship Announcement — ${upasabhaName}*\n\n` +
        `Congratulations to *${parsed.data.honoree_name}*!\n` +
        `Achievement: ${parsed.data.achievement}\n` +
        (parsed.data.course ? `Course: ${parsed.data.course}\n` : "") +
        (parsed.data.institution ? `Institution: ${parsed.data.institution}\n` : "") +
        (parsed.data.upasabha_message ? `\n${parsed.data.upasabha_message}` : "") +
        `\n\n— Yogakshema Sabha`;

      // Fire and forget — don't delay the API response
      sendWhatsAppBulk(phones, msg).catch((e) =>
        console.error("[scholarships] WhatsApp bulk send failed:", e),
      );
    }
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const adminRow = await getAdminUpasabha(user.id);
  if (!adminRow || adminRow.role !== "upa_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { id, ...rest } = body ?? {};
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const parsed = scholarshipSchema.partial().safeParse(rest);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const admin = supabaseAdmin();
  await admin.from("scholarships").update(parsed.data).eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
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
  if (!adminRow || adminRow.role !== "upa_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = supabaseAdmin();
  await admin.from("scholarships").delete().eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  return NextResponse.json({ ok: true });
}
