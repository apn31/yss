import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import UpaAdminSidebar from "@/components/layout/UpaAdminSidebar";
import YssButton from "@/components/ui/YssButton";

export const dynamic = "force-dynamic";

interface Props {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export default async function UpaAdminLayout({ children, params }: Props) {
  const { slug } = await params;

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  // Verify the caller is a upa_admin for this specific upasabha.
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("role, name, upasabha:upasabhas(id, name, slug)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow || adminRow.role !== "upa_admin") redirect("/auth/login");

  const upa = (adminRow.upasabha as unknown) as { id: string; name: string; slug: string } | null;
  if (!upa || upa.slug !== slug) redirect("/auth/login");

  return (
    <div className="flex min-h-screen bg-gray-50">
      <UpaAdminSidebar
        slug={slug}
        adminName={adminRow.name ?? user.email ?? "Admin"}
        upasabhaName={upa.name}
      />
      <main className="flex-1 overflow-auto">{children}</main>
      <YssButton href={`/upasabha/${slug}/admin/dashboard`} />
    </div>
  );
}
