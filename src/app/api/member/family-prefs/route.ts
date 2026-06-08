import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";

const schema = z.object({
  marriage_opted_in: z.boolean().optional(),
  job_board_opted_in: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const raw = await req.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const admin = supabaseAdmin();
  const { data: fam } = await admin.from("families").select("id").eq("user_id", user.id).maybeSingle();
  if (!fam) return NextResponse.json({ error: "Family not found" }, { status: 404 });

  const updates: Record<string, boolean> = {};
  if (parsed.data.marriage_opted_in !== undefined) updates.marriage_opted_in = parsed.data.marriage_opted_in;
  if (parsed.data.job_board_opted_in !== undefined) updates.job_board_opted_in = parsed.data.job_board_opted_in;

  if (Object.keys(updates).length === 0) return NextResponse.json({ ok: true });

  const { error } = await admin.from("families").update(updates).eq("id", fam.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
