import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus, Pencil } from "lucide-react";

interface Props { params: Promise<{ slug: string }> }

export default async function MarriageAdminPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: listings } = await admin.from("marriage_listings").select("*, family:families(illam_name, head_name)").eq("upasabha_id", adminRow?.upasabha_id).order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Marriage Portal</h1>
          <p className="mt-1 text-sm text-gray-500">Listings from your upasabha. Members can post their own listings from their portal.</p>
        </div>
        <Link href={`/upasabha/${slug}/admin/services/marriage/new`} className="btn-primary gap-2"><Plus className="h-4 w-4" /> Add Listing</Link>
      </div>
      <div className="card overflow-hidden p-0">
        {!listings?.length ? (
          <p className="py-12 text-center text-sm text-gray-400">No marriage listings from this upasabha yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">Illam</th>
                <th className="px-4 py-3 text-left">Gender</th>
                <th className="px-4 py-3 text-left">Gotra</th>
                <th className="px-4 py-3 text-left">Qualification</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Posted</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {listings.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{(l.family as {illam_name?: string} | null)?.illam_name ?? "—"}</td>
                  <td className="px-4 py-3 capitalize text-gray-600">{l.gender ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500">{l.gotra ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500">{l.qualification ?? "—"}</td>
                  <td className="px-4 py-3"><span className={`badge ${l.is_active ? "badge-active" : "badge-pending"}`}>{l.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="px-4 py-3 text-gray-400">{formatDate(l.created_at)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/upasabha/${slug}/admin/services/marriage/${l.id}/edit`} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-sabha-700 hover:bg-sabha-50">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
