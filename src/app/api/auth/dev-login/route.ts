import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase-admin";

// This route ONLY works in development. NODE_ENV is replaced at build time,
// so the guard below becomes `if ('production' !== 'development')` in prod
// builds — the entire handler body is dead code and the route returns 403.
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const email = process.env.DEV_BYPASS_EMAIL?.trim();
  if (!email) {
    return NextResponse.json(
      { error: "DEV_BYPASS_EMAIL is not set in .env.local" },
      { status: 500 },
    );
  }

  const admin = supabaseAdmin();

  // generateLink with type 'magiclink' does NOT send an email.
  // It returns email_otp — the plain-text token we can verify immediately.
  // If the email does not exist yet, Supabase creates the user automatically.
  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });

  if (linkError || !linkData.properties?.email_otp) {
    return NextResponse.json(
      { error: linkError?.message ?? "Failed to generate dev token" },
      { status: 400 },
    );
  }

  // Collect cookies that verifyOtp wants to set. We cannot use next/headers
  // here (read-only in route handlers), so we buffer them and apply to the
  // NextResponse directly.
  type CookieEntry = {
    name: string;
    value: string;
    options: Parameters<ReturnType<typeof NextResponse.json>["cookies"]["set"]>[2];
  };
  const pendingCookies: CookieEntry[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => [],
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach((c) => pendingCookies.push(c as CookieEntry));
        },
      },
    },
  );

  const { data: verifyData, error: verifyError } =
    await supabase.auth.verifyOtp({
      email,
      token: linkData.properties.email_otp,
      type: "email",
    });

  if (verifyError || !verifyData.user) {
    return NextResponse.json(
      { error: verifyError?.message ?? "Token verification failed" },
      { status: 400 },
    );
  }

  // Resolve destination using the same role-check logic as the login page.
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha:upasabhas(slug)")
    .eq("user_id", verifyData.user.id)
    .maybeSingle();

  let destination = "/member/dashboard";
  if (adminRow?.role === "state_admin") {
    destination = "/admin/dashboard";
  } else if (adminRow?.role === "upa_admin") {
    const upa = adminRow.upasabha as { slug?: string } | null;
    if (upa?.slug) destination = `/upasabha/${upa.slug}/admin/dashboard`;
  }

  const res = NextResponse.json({ ok: true, destination });
  pendingCookies.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });
  return res;
}
