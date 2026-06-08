import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

const familyUpdateSchema = z.object({
  illam_name: z.string().trim().min(2).max(120),
  head_name:  z.string().trim().min(2).max(120),
  gotra:      z.string().trim().min(1).max(80),
  village:    z.string().trim().min(1).max(120),
  address:    z.string().trim().min(3).max(500),
  pincode:    z.string().trim().regex(/^\d{6}$/),
});

const memberUpdateSchema = z.object({
  id:            z.string().uuid(),
  name:          z.string().trim().min(2).max(120),
  dob:           z.string().trim().optional().or(z.literal("")),
  gender:        z.enum(["male", "female", "other"]).optional().or(z.literal("")),
  phone:         z.string().trim().optional().or(z.literal("")),
  email:         z.string().trim().email().optional().or(z.literal("")),
  qualification: z.string().trim().max(160).optional().or(z.literal("")),
  profession:    z.string().trim().max(160).optional().or(z.literal("")),
});

const bodySchema = z.object({
  family:  familyUpdateSchema,
  members: z.array(memberUpdateSchema).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: familyId } = await params;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("role, upasabha_id").eq("user_id", user.id).maybeSingle();
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { family, members } = parsed.data;

  // Verify this family belongs to the admin's upasabha
  const { data: existing } = await admin.from("families").select("id").eq("id", familyId).eq("upasabha_id", adminRow.upasabha_id).maybeSingle();
  if (!existing) return NextResponse.json({ error: "Family not found" }, { status: 404 });

  // Update family row
  const { error: famErr } = await admin.from("families").update({ ...family, updated_at: new Date().toISOString() }).eq("id", familyId);
  if (famErr) return NextResponse.json({ error: famErr.message }, { status: 500 });

  // Update each member row
  if (members && members.length > 0) {
    for (const m of members) {
      const { id: memberId, ...fields } = m;
      await admin.from("members").update({
        name:          fields.name,
        dob:           fields.dob || null,
        gender:        fields.gender || null,
        phone:         fields.phone || null,
        email:         fields.email || null,
        qualification: fields.qualification || null,
        profession:    fields.profession || null,
        updated_at:    new Date().toISOString(),
      }).eq("id", memberId).eq("family_id", familyId);
    }
  }

  return NextResponse.json({ ok: true });
}
