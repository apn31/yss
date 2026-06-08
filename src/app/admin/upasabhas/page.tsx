import Link from "next/link";
import { Building2, MapPin, User, Phone, ArrowRight } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase-admin";
import ApproveRejectButtons from "@/components/admin/ApproveRejectButtons";
import { formatDate } from "@/lib/utils";
import type { Upasabha, UpasabhaStatus } from "@/types";

export const dynamic = "force-dynamic";

const STATUS_ORDER: Record<UpasabhaStatus, number> = {
  pending: 0,
  approved: 1,
  active: 2,
  rejected: 3,
  suspended: 4,
};

function statusBadgeClass(status: UpasabhaStatus): string {
  switch (status) {
    case "pending":
      return "badge-pending";
    case "approved":
      return "badge-approved";
    case "active":
      return "badge-active";
    case "suspended":
      return "badge-suspended";
    default:
      return "badge-info";
  }
}

async function getUpasabhas(): Promise<Upasabha[]> {
  try {
    const admin = supabaseAdmin();
    const { data } = await admin
      .from("upasabhas")
      .select("*")
      .order("created_at", { ascending: false });
    const list = (data as Upasabha[] | null) ?? [];
    return list.sort(
      (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status],
    );
  } catch {
    return [];
  }
}

export default async function AdminUpasabhasPage() {
  const upasabhas = await getUpasabhas();

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Upasabhas</h1>
        <p className="mt-1 text-gray-600">
          Review, approve and manage every upasabha across the state.
        </p>
      </header>

      {upasabhas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sabha-200 bg-sabha-50/40 p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-sabha-400" />
          <p className="mt-3 text-sm font-medium text-gray-700">
            No upasabhas yet
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Registrations submitted from the public site will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {upasabhas.map((u) => (
            <div
              key={u.id}
              className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/upasabhas/${u.id}`}
                    className="truncate text-lg font-semibold text-gray-900 hover:text-sabha-700"
                  >
                    {u.name}
                  </Link>
                  <span className={statusBadgeClass(u.status)}>{u.status}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-sabha-600" />
                    {u.district}
                  </span>
                  {u.president_name ? (
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-sabha-600" />
                      {u.president_name}
                    </span>
                  ) : null}
                  {u.phone ? (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-sabha-600" />
                      {u.phone}
                    </span>
                  ) : null}
                  <span className="text-gray-400">
                    {formatDate(u.created_at)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {u.status === "pending" ? (
                  <ApproveRejectButtons upasabhaId={u.id} />
                ) : null}
                <Link
                  href={`/admin/upasabhas/${u.id}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-sabha-700 hover:text-sabha-800"
                >
                  View
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
