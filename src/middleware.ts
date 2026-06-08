import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Auth middleware.
 *
 * 1. Refreshes the Supabase auth session cookie on every matched request
 *    (required by @supabase/ssr so server components see a valid session).
 * 2. Gates the protected areas — /admin/*, /member/* and
 *    /upasabha/<slug>/admin/* — redirecting anonymous visitors to /login.
 *
 * Fine-grained role checks (state_admin vs upa_admin vs member) are enforced in
 * each section's layout, which can query admin_users / families.
 */
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "anon-key-not-set";

const UPA_ADMIN_RE = /^\/upasabha\/[^/]+\/admin(\/|$)/;

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/member" ||
    pathname.startsWith("/member/") ||
    UPA_ADMIN_RE.test(pathname)
  );
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Wrap getUser in try/catch: if Supabase is unreachable or the key is
  // invalid this must not crash the middleware (which would 500 every page).
  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    // Auth service unavailable — treat request as unauthenticated.
  }

  const { pathname } = request.nextUrl;

  if (!user && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  // Run on everything except Next internals and static asset files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
