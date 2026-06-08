import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { upasabhaRegisterSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { DISTRICT_CODES } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/upasabha/register — public upasabha registration (status=pending). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = upasabhaRegisterSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Validation failed.";
    return NextResponse.json({ ok: false, error: first }, { status: 400 });
  }

  const input = parsed.data;
  const admin = supabaseAdmin();

  // Build a unique slug from the name (fall back to the district for non-Latin
  // names), checking the DB so we never collide on the UNIQUE(slug) constraint.
  const districtCode = (DISTRICT_CODES[input.district] ?? "upa").toLowerCase();
  const base = slugify(input.name) || `${districtCode}-upasabha`;

  let slug = base;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate =
      attempt === 0
        ? base
        : attempt === 1
          ? `${base}-${districtCode}`
          : `${base}-${districtCode}-${attempt}`;
    const { data: existing, error } = await admin
      .from("upasabhas")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (error) {
      return NextResponse.json(
        { ok: false, error: "Could not register right now. Please try again." },
        { status: 500 },
      );
    }
    if (!existing) {
      slug = candidate;
      break;
    }
    // As a final fallback append a short random suffix.
    if (attempt === 5) {
      slug = `${base}-${Math.random().toString(36).slice(2, 7)}`;
    }
  }

  const { data, error } = await admin
    .from("upasabhas")
    .insert({
      name: input.name,
      name_ml: input.name_ml || null,
      district: input.district,
      slug,
      status: "pending",
      president_name: input.president_name,
      phone: input.phone,
      email: input.email || null,
      office_address: input.office_address || null,
      // Admin credentials — stored temporarily until the state admin approves.
      // The approve API creates the Supabase Auth user and then clears admin_password.
      admin_email: input.admin_email,
      admin_password: input.admin_password,
      fee_amount: 0,
    })
    .select("id, slug")
    .single();

  if (error) {
    // 23505 = unique_violation (likely the UNIQUE(name, district) constraint).
    if (error.code === "23505") {
      return NextResponse.json(
        {
          ok: false,
          error: `An upasabha with this name already exists in ${input.district}.`,
        },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Could not register right now. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, data }, { status: 201 });
}
