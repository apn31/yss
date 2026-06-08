import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { UserPlus, Search } from "lucide-react";
import FamilyActions from "@/components/admin/FamilyActions";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string; q?: string }>;
}

export default async function MembersPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { status = "pending", q } = await searchParams;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin
    .from("admin_users")
    .select("upasabha_id")
    .eq("user_id", user!.id)
    .single();

  const upasabhaId = adminRow?.upasabha_id;

  // Fetch head member phone for each family (needed for WhatsApp warning in FamilyActions)
  let query = admin
    .from("families")
    .select("id, illam_name, head_name, gotra, village, status, joined_at, is_duplicate_flagged")
    .eq("upasabha_id", upasabhaId)
    .order("joined_at", { ascending: false });

  if (status !== "all") query = query.eq("status", status);
  if (q) query = query.or(`illam_name.ilike.%${q}%,head_name.ilike.%${q}%,village.ilike.%${q}%`);

  const { data: families } = await query.limit(50);

  // Get head member phones in batch for the fetched families
  const familyIds = (families ?? []).map((f) => f.id);
  const { data: headMembers } = familyIds.length > 0
    ? await admin
        .from("members")
        .select("family_id, phone")
        .in("family_id", familyIds)
        .eq("is_head", true)
    : { data: [] };

  const phoneByFamily: Record<string, string | null> = {};
  (headMembers ?? []).forEach((m) => {
    phoneByFamily[m.family_id] = m.phone ?? null;
  });

  const tabs = [
    { label: "Pending",  value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
    { label: "All",      value: "all" },
  ];

  const statusBadge: Record<string, string> = {
    pending:   "badge-pending",
    approved:  "badge-active",
    rejected:  "badge-suspended",
    suspended: "badge-suspended",
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Members</h1>
        <Link href={`/upasabha/${slug}/admin/members/register`} className="btn-primary gap-2">
          <UserPlus className="h-4 w-4" /> Register Family
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-gray-200 bg-white p-0.5">
          {tabs.map((t) => (
            <Link
              key={t.value}
              href={`?status=${t.value}`}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                status === t.value
                  ? "bg-sabha-600 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>

        <form className="flex flex-1 items-center gap-2">
          <input type="hidden" name="status" value={status} />
          <div className="relative max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              name="q"
              defaultValue={q}
              className="input-field py-1.5 pl-9 text-sm"
              placeholder="Search illam, name, village…"
            />
          </div>
          <button type="submit" className="btn-secondary py-1.5 text-sm">Search</button>
        </form>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        {!families?.length ? (
          <p className="py-12 text-center text-sm text-gray-400">No families found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Illam</th>
                  <th className="px-4 py-3 text-left">Head</th>
                  <th className="px-4 py-3 text-left">Village</th>
                  <th className="px-4 py-3 text-left">Applied</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {families.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {f.illam_name}
                      {f.is_duplicate_flagged && (
                        <span
                          title="Similar family exists — verify before approving"
                          className="ml-2 cursor-help rounded bg-yellow-100 px-1.5 py-0.5 text-[10px] font-bold text-yellow-700"
                        >
                          DUPE?
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{f.head_name}</td>
                    <td className="px-4 py-3 text-gray-600">{f.village}</td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(f.joined_at)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusBadge[f.status] ?? "badge-pending"}`}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {f.status === "pending" && (
                        <FamilyActions
                          familyId={f.id}
                          familyName={f.illam_name}
                          headPhone={phoneByFamily[f.id] ?? undefined}
                        />
                      )}
                      {f.status === "rejected" && (
                        <FamilyActions
                          familyId={f.id}
                          familyName={f.illam_name}
                          isRejected
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/upasabha/${slug}/admin/members/${f.id}`}
                        className="text-xs text-sabha-600 hover:text-sabha-800 font-medium"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
