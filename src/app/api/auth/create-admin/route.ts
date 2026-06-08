import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { emailSchema, phoneSchema } from "@/lib/validations";

const bodySchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["state_admin", "upa_admin"]),
  upasabha_id: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(120),
  phone: phoneSchema.optional().or(z.literal("")),
});

export async function POST(req: Request) {
  // Only state admins may call this endpoint.
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const admin = supabaseAdmin();

  const { data: callerRow } = await admin
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (callerRow?.role !== "state_admin") {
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

  const { email, password, role, upasabha_id, name, phone } = parsed.data;

  if (role === "upa_admin" && !upasabha_id) {
    return NextResponse.json(
      { error: "upasabha_id is required for upa_admin" },
      { status: 422 },
    );
  }

  // Create the Supabase auth user with email already confirmed so they can
  // log in immediately without going through the confirmation flow.
  const { data: newAuthUser, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (createError || !newAuthUser.user) {
    return NextResponse.json(
      { error: createError?.message ?? "Failed to create auth user" },
      { status: 400 },
    );
  }

  const newUserId = newAuthUser.user.id;

  const { error: insertError } = await admin.from("admin_users").insert({
    user_id: newUserId,
    upasabha_id: upasabha_id ?? null,
    role,
    name,
    phone: phone || null,
    assigned_by: user.id,
  });

  if (insertError) {
    // Roll back the auth user so we don't leave an orphaned account.
    await admin.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, user_id: newUserId });
}
