import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendWhatsApp } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_PASSWORD = "Welcome@1234";

/**
 * POST /api/upasabha/approve — state_admin only.
 *
 * Body: {
 *   id: string
 *   action?: "approve" | "reject" | "reinstate"
 *   reason?: string               // rejection reason (stored in settings log, optional)
 *   send_whatsapp_warning?: boolean // send WhatsApp to president before rejecting
 * }
 *
 * Actions:
 *   approve   — set status='approved', create Auth user, create admin_users row
 *   reject    — set status='rejected' (never-approved registration denied)
 *   reinstate — alias for approve when already rejected/suspended (re-approves)
 *
 * The 'rejected' status (migration 007) is distinct from 'suspended':
 *   'rejected'  = registration was never approved and has been denied
 *   'suspended' = was active/approved, later suspended by state admin
 * Both can be reversed via the approve/reinstate action.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    action?: "approve" | "reject" | "reinstate";
    reason?: string;
    send_whatsapp_warning?: boolean;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ ok: false, error: "Missing upasabha id." }, { status: 400 });
  }
  const action = body.action ?? "approve";

  // ── Authenticate caller ────────────────────────────────────────
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Not authenticated." }, { status: 401 });
  }

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow || adminRow.role !== "state_admin" || adminRow.upasabha_id) {
    return NextResponse.json(
      { ok: false, error: "Only the state administration can do this." },
      { status: 403 },
    );
  }

  // ── Fetch full upasabha row ────────────────────────────────────
  const { data: upa, error: fetchErr } = await admin
    .from("upasabhas")
    .select("id, name, status, admin_email, admin_password, president_name, phone")
    .eq("id", body.id)
    .single();

  if (fetchErr || !upa) {
    return NextResponse.json({ ok: false, error: "Upasabha not found." }, { status: 404 });
  }

  // ── REJECT path ───────────────────────────────────────────────
  if (action === "reject") {
    // Optional: send WhatsApp warning to president first
    if (body.send_whatsapp_warning && upa.phone) {
      const upasabhaName = upa.name as string;
      const msg =
        `Dear ${(upa.president_name as string | null) ?? "Secretary"},\n\n` +
        `We regret to inform you that the registration of *${upasabhaName}* with ` +
        `Yogakshema Sabha has not been approved at this time.\n\n` +
        (body.reason ? `Reason: ${body.reason}\n\n` : "") +
        `Please contact the state office for more information or to re-apply.\n\n` +
        `— Yogakshema Sabha`;
      // Fire and forget — rejection proceeds regardless of WhatsApp delivery
      sendWhatsApp(upa.phone as string, msg).catch((e) =>
        console.error("[approve route] WhatsApp warning failed:", e),
      );
    }

    const { error } = await admin
      .from("upasabhas")
      .update({ status: "rejected" })
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ ok: false, error: "Could not update the upasabha." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // ── APPROVE / REINSTATE path ──────────────────────────────────

  // If this upasabha already has an auth user (re-approving rejected/suspended),
  // just flip the status back to 'approved' without creating a new Auth user.
  const existingAdmin = await admin
    .from("admin_users")
    .select("id")
    .eq("upasabha_id", body.id)
    .eq("role", "upa_admin")
    .maybeSingle();

  if (existingAdmin.data) {
    // Re-approve: just update status, no new auth user needed
    const { error } = await admin
      .from("upasabhas")
      .update({ status: "approved", approved_at: new Date().toISOString() })
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ ok: false, error: "Could not reinstate the upasabha." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // First-time approval: create Auth user + admin_users row
  if (!(upa.admin_email as string | null)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No admin email on record for this upasabha. Use the manual fix " +
          "endpoint POST /api/auth/create-upa-admin to add one before approving.",
      },
      { status: 422 },
    );
  }

  // 1. Update status first
  const { error: updateErr } = await admin
    .from("upasabhas")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("id", body.id);

  if (updateErr) {
    return NextResponse.json({ ok: false, error: "Could not approve the upasabha." }, { status: 500 });
  }

  // 2. Create Auth user
  const password: string = (upa.admin_password as string | null) || DEFAULT_PASSWORD;
  const { data: authData, error: authErr } = await admin.auth.admin.createUser({
    email: upa.admin_email as string,
    password,
    email_confirm: true,
  });

  if (authErr || !authData.user) {
    // Roll back
    await admin.from("upasabhas").update({ status: "pending", approved_at: null }).eq("id", body.id);
    return NextResponse.json(
      {
        ok: false,
        error:
          authErr?.message ??
          "Failed to create admin login. The email may already be registered.",
      },
      { status: 400 },
    );
  }

  const newUserId = authData.user.id;

  // 3. Insert admin_users row
  const { error: insertErr } = await admin.from("admin_users").insert({
    user_id: newUserId,
    upasabha_id: body.id,
    role: "upa_admin",
    name: (upa.president_name as string | null) ?? "Upasabha Admin",
    phone: (upa.phone as string | null) ?? null,
    assigned_by: user.id,
  });

  if (insertErr) {
    await admin.auth.admin.deleteUser(newUserId);
    await admin.from("upasabhas").update({ status: "pending", approved_at: null }).eq("id", body.id);
    return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
  }

  // 4. Clear stored password
  await admin.from("upasabhas").update({ admin_password: null }).eq("id", body.id);

  return NextResponse.json({
    ok: true,
    credentials: { email: upa.admin_email as string, password },
  });
}
