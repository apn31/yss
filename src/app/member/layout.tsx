import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import MemberSidebar from "@/components/layout/MemberSidebar";

export const dynamic = "force-dynamic";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  // If the user is actually an admin, redirect them to the right panel.
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, upasabha:upasabhas(slug)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminRow?.role === "state_admin") redirect("/admin/dashboard");
  if (adminRow?.role === "upa_admin") {
    const upa = (adminRow.upasabha as unknown) as { slug: string } | null;
    if (upa?.slug) redirect(`/upasabha/${upa.slug}/admin/dashboard`);
  }

  // Load the family record for the sidebar label.
  const { data: family } = await admin
    .from("families")
    .select("illam_name")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MemberSidebar familyName={family?.illam_name ?? "My Family"} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
