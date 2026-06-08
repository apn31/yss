import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import AdminSidebar from "@/components/layout/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  // Confirm the caller is a state admin. The DB read is wrapped so a connection
  // error doesn't leak through, but redirect() must stay OUTSIDE the try/catch
  // (it works by throwing, and a catch would swallow it).
  let adminRow: {
    role: string | null;
    upasabha_id: string | null;
    name: string | null;
  } | null = null;
  let dbError = false;
  try {
    const admin = supabaseAdmin();
    const { data } = await admin
      .from("admin_users")
      .select("role, upasabha_id, name")
      .eq("user_id", user.id)
      .maybeSingle();
    adminRow = data;
  } catch {
    dbError = true;
  }

  if (dbError || !adminRow || adminRow.role !== "state_admin" || adminRow.upasabha_id) {
    redirect("/auth/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 lg:flex-row">
      <AdminSidebar adminName={adminRow.name ?? undefined} />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
