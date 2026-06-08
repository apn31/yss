import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

export async function GET() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const admin = supabaseAdmin();
  const { data } = await admin
    .from("upasabhas")
    .select("id, name, district")
    .eq("status", "active")
    .order("name");

  return NextResponse.json(data ?? []);
}
