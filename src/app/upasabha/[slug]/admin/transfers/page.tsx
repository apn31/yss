import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import { ArrowRight, ArrowLeft } from "lucide-react";
import TransferActions from "./TransferActions";
import InitiateTransfer from "./InitiateTransfer";

interface Props { params: Promise<{ slug: string }> }

export default async function TransfersPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const upaId = adminRow?.upasabha_id;

  const [incRes, outRes] = await Promise.all([
    admin.from("transfer_log")
      .select("*, family:families(illam_name, head_name), from_upasabha:upasabhas!from_upasabha_id(name), to_upasabha:upasabhas!to_upasabha_id(name)")
      .eq("to_upasabha_id", upaId).order("created_at", { ascending: false }).limit(30),
    admin.from("transfer_log")
      .select("*, family:families(illam_name, head_name), from_upasabha:upasabhas!from_upasabha_id(name), to_upasabha:upasabhas!to_upasabha_id(name)")
      .eq("from_upasabha_id", upaId).order("created_at", { ascending: false }).limit(30),
  ]);

  const incoming = incRes.data ?? [];
  const outgoing = outRes.data ?? [];

  const statusBadge: Record<string, string> = {
    pending: "badge-pending",
    accepted: "badge-active",
    rejected: "badge-rejected",
  };

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Transfers</h1>
        <InitiateTransfer upasabhaId={upaId ?? ""} />
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
          <ArrowRight className="h-4 w-4" /> Incoming Requests
        </h2>
        {!incoming.length ? (
          <p className="text-sm text-gray-400">No incoming transfers</p>
        ) : (
          <div className="card overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Family</th>
                  <th className="px-4 py-3 text-left">From</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {incoming.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{(t.family as {illam_name?: string} | null)?.illam_name}</p>
                      <p className="text-xs text-gray-400">{(t.family as {head_name?: string} | null)?.head_name}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{(t.from_upasabha as {name?: string} | null)?.name}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[140px] truncate">{t.reason ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-400">{formatDate(t.created_at)}</td>
                    <td className="px-4 py-3"><span className={`badge ${statusBadge[t.status] ?? "badge-pending"}`}>{t.status}</span></td>
                    <td className="px-4 py-3 text-right">
                      {t.status === "pending" && <TransferActions transferId={t.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
          <ArrowLeft className="h-4 w-4" /> Outgoing Requests
        </h2>
        {!outgoing.length ? (
          <p className="text-sm text-gray-400">No outgoing transfers</p>
        ) : (
          <div className="card overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Family</th>
                  <th className="px-4 py-3 text-left">To</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {outgoing.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{(t.family as {illam_name?: string} | null)?.illam_name}</p>
                      <p className="text-xs text-gray-400">{(t.family as {head_name?: string} | null)?.head_name}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{(t.to_upasabha as {name?: string} | null)?.name}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[140px] truncate">{t.reason ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-400">{formatDate(t.created_at)}</td>
                    <td className="px-4 py-3"><span className={`badge ${statusBadge[t.status] ?? "badge-pending"}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
