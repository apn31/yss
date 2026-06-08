import {
  createBrowserClient as createSSRBrowserClient,
  createServerClient as createSSRServerClient,
} from "@supabase/ssr";

/**
 * Supabase clients built on `@supabase/ssr`.
 *
 * - `createBrowserClient()` — for Client Components (browser).
 * - `createServerClient()`  — for Server Components, Route Handlers and Server
 *   Actions; reads/writes the auth cookies via `next/headers`.
 *
 * Fallback values keep `next build` from throwing before `.env.local` exists;
 * real requests require the actual project URL + anon key.
 */
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "anon-key-not-set";

export function createBrowserClient() {
  return createSSRBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export async function createServerClient() {
  // Imported dynamically (not at module top-level) so that Client Components
  // importing `createBrowserClient` from this same file never pull the
  // server-only `next/headers` module into the browser bundle.
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();

  return createSSRServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // `setAll` was called from a Server Component where cookies are
          // read-only. This is safe to ignore — the middleware refreshes the
          // session cookie on every request.
        }
      },
    },
  });
}
