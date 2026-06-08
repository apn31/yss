import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

export async function POST(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("role, upasabha_id").eq("user_id", user.id).maybeSingle();
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const { family_id, gender, dob, gotra, qualification, profession, about, time_of_birth, place_of_birth, birth_nakshatra, partner_expectation, father_name, father_profession, mother_name, mother_illam, siblings, jataka_url, is_visible_to_all } = body ?? {};
  if (!family_id || !gender) return NextResponse.json({ error: "family_id and gender required" }, { status: 400 });
  const { data: family } = await admin.from("families").select("id, upasabha_id").eq("id", family_id).eq("upasabha_id", adminRow.upasabha_id).maybeSingle();
  if (!family) return NextResponse.json({ error: "Family not found in your upasabha" }, { status: 404 });
  const { data, error } = await admin.from("marriage_listings").insert({
    family_id, upasabha_id: family.upasabha_id, gender,
    dob: dob || null, gotra: gotra || null, qualification: qualification || null,
    profession: profession || null, about: about || null,
    time_of_birth: time_of_birth || null, place_of_birth: place_of_birth || null,
    birth_nakshatra: birth_nakshatra || null, partner_expectation: partner_expectation || null,
    father_name: father_name || null, father_profession: father_profession || null,
    mother_name: mother_name || null, mother_illam: mother_illam || null,
    siblings: Array.isArray(siblings) ? siblings : null,
    jataka_url: jataka_url || null, is_visible_to_all: !!is_visible_to_all, is_active: true,
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("role, upasabha_id").eq("user_id", user.id).maybeSingle();
  if (!adminRow || adminRow.role !== "upa_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const { id, ...rest } = body ?? {};
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const allowed = ["gender","dob","gotra","qualification","profession","about","time_of_birth","place_of_birth","birth_nakshatra","partner_expectation","father_name","father_profession","mother_name","mother_illam","siblings","jataka_url","is_visible_to_all","is_active"];
  const updates: Record<string, unknown> = {};
  for (const key of allowed) { if (key in rest) updates[key] = rest[key] || null; }
  if ("is_visible_to_all" in rest) updates.is_visible_to_all = !!rest.is_visible_to_all;
  if ("is_active" in rest) updates.is_active = !!rest.is_active;
  if ("siblings" in rest) updates.siblings = Array.isArray(rest.siblings) ? rest.siblings : null;
  const { error } = await admin.from("marriage_listings").update(updates).eq("id", id).eq("upasabha_id", adminRow.upasabha_id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
