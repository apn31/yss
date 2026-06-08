import { redirect } from "next/navigation";

// The login page moved to /auth/login. Keep this redirect for any
// bookmarks or links that still point to /login.
export default function LegacyLoginRedirect() {
  redirect("/auth/login");
}
