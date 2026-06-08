import Link from "next/link";
import {
  Building2,
  Clock,
  CheckCircle2,
  Users,
  MapPin,
  Phone,
  User,
  ArrowRight,
} from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase-admin";
import ApproveRejectButtons from "@/components/admin/ApproveRejectButtons";
import { formatDate } from "@/lib/utils";
import type { Upasabha } from "@/types";

export const dynamic = "force-dynamic";

interface Dashboard {
  totalUpasabhas: number;
  pending: number;
  active: number;
  members: number;
  pendingList: Upasabha[];
}

async function getDashboard(): Promise<Dashboard> {
  try {
    const admin = supabaseAdmin();
    const [totalUpa, pendingCount, activeCount, membersCount, pendingList] =
      await Promise.all([
        admin.from("upasabhas").select("id", { count: "exact", head: true }),
        admin
          .from("upasabhas")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        admin
          .from("upasabhas")
          .select("id", { count: "exact", head: true })
          .in("status", ["approved", "active"]),
        admin
          .from("members")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved"),
        admin
          .from("upasabhas")
          .select("*")
          .eq("status", "pending")
          .order("created_at", { ascending: true })
          .limit(20),
      ]);
    return {
      totalUpasabhas: totalUpa.count ?? 0,
      pending: pendingCount.count ?? 0,
      active: activeCount.count ?? 0,
      members: membersCount.count ?? 0,
      pendingList: (pendingList.data as Upasabha[] | null) ?? [],
    };
  } catch {
    return {
      totalUpasabhas: 0,
      pending: 0,
      active: 0,
      members: 0,
      pendingList: [],
    };
  }
}

export default async function AdminDashboardPage() {
  const data = await getDashboard();

  const stats = [
    { label: "Total upasabhas", value: data.totalUpasabhas, icon: Building2 },
    { label: "Pending approval", value: data.pending, icon: Clock },
    { label: "Active upasabhas", value: data.active, icon: CheckCircle2 },
    { label: "Approved members", value: data.members, icon: Users },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-600">
          Overview of the statewide Yogakshema Sabha network.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                <stat.icon className="h-5 w-5" />
              </span>
              <span className="text-3xl font-bold text-gray-900">
                {stat.value}
              </span>
            </div>
            <p className="mt-3 text-sm text-gray-600">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            Pending upasabha approvals
          </h2>
          <Link
            href="/admin/upasabhas"
            className="inline-flex items-center gap-1 text-sm font-medium text-sabha-700 hover:text-sabha-800"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {data.pendingList.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-sabha-200 bg-sabha-50/40 p-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <p className="mt-3 text-sm font-medium text-gray-700">
              All caught up
            </p>
            <p className="mt-1 text-sm text-gray-500">
              There are no upasabhas awaiting approval.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {data.pendingList.map((u) => (
              <div
                key={u.id}
                className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/upasabhas/${u.id}`}
                      className="text-lg font-semibold text-gray-900 hover:text-sabha-700"
                    >
                      {u.name}
                    </Link>
                    <span className="badge-pending">pending</span>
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
                      Registered {formatDate(u.created_at)}
                    </span>
                  </div>
                </div>
                <ApproveRejectButtons upasabhaId={u.id} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
