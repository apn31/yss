import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { emailSchema, phoneSchema } from "@/lib/validations";

/**
 * POST /api/auth/create-upa-admin
 *
 * Development-only endpoint to manually create a Supabase Auth user and
 * admin_users row for an upasabha that was registered before the
 * admin_email / admin_password columns were added.
 *
 * Returns 403 in any environment where NODE_ENV !== 'development'.
 *
 * Body:
 *   upasabha_id  UUID
 *   email        string
 *   password     string (min 8 chars)
 *   name         string (admin's display name)
 *   phone        string (optional 10-digit Indian mobile)
 */

const bodySchema = z.object({
  upasabha_id: z.string().uuid("upasabha_id must be a UUID"),
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2).max(120),
  phone: phoneSchema.optional().or(z.literal("")),
});

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { upasabha_id, email, password, name, phone } = parsed.data;
  const admin = supabaseAdmin();

  // Verify the upasabha exists.
  const { data: upa, error: upaErr } = await admin
    .from("upasabhas")
    .select("id, status")
    .eq("id", upasabha_id)
    .single();

  if (upaErr || !upa) {
    return NextResponse.json({ error: "Upasabha not found" }, { status: 404 });
  }

  // Check for an existing admin_users row for this upasabha.
  const { data: existing } = await admin
    .from("admin_users")
    .select("id")
    .eq("upasabha_id", upasabha_id)
    .eq("role", "upa_admin")
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "An upa_admin already exists for this upasabha" },
      { status: 409 },
    );
  }

  // Create the Supabase Auth user.
  const { data: authData, error: authErr } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (authErr || !authData.user) {
    return NextResponse.json(
      {
        error:
          authErr?.message ??
          "Failed to create auth user. Email may already be registered.",
      },
      { status: 400 },
    );
  }

  const newUserId = authData.user.id;

  // Insert the admin_users row.
  const { error: insertErr } = await admin.from("admin_users").insert({
    user_id: newUserId,
    upasabha_id,
    role: "upa_admin",
    name,
    phone: phone || null,
  });

  if (insertErr) {
    await admin.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  // Also stamp admin_email on the upasabhas row so it shows in the admin panel.
  await admin
    .from("upasabhas")
    .update({ admin_email: email, status: "approved", approved_at: new Date().toISOString() })
    .eq("id", upasabha_id);

  return NextResponse.json({
    ok: true,
    user_id: newUserId,
    message: `Upasabha admin created. Login with ${email} / ${password}`,
  });
}
