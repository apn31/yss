import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import { Users, Clock, CheckCircle, Newspaper, CalendarDays, Briefcase } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function UpaAdminDashboard({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = supabaseAdmin();

  const { data: adminRow } = await admin
    .from("admin_users")
    .select("upasabha:upasabhas(id, name, district, president_name, status)")
    .eq("user_id", user!.id)
    .single();

  const upa = (adminRow?.upasabha as unknown) as {
    id: string;
    name: string;
    district: string;
    president_name: string | null;
    status: string;
  } | null;

  if (!upa) return null;

  const [
    { count: totalMembers },
    { count: pendingFamilies },
    { count: newsCount },
    { count: eventsCount },
    { count: jobsCount },
    { data: recentPending },
  ] = await Promise.all([
    admin.from("members").select("id", { count: "exact", head: true }).eq("upasabha_id", upa.id).eq("status", "approved"),
    admin.from("families").select("id", { count: "exact", head: true }).eq("upasabha_id", upa.id).eq("status", "pending"),
    admin.from("news").select("id", { count: "exact", head: true }).eq("upasabha_id", upa.id),
    admin.from("events").select("id", { count: "exact", head: true }).eq("upasabha_id", upa.id),
    admin.from("job_listings").select("id", { count: "exact", head: true }).eq("upasabha_id", upa.id),
    admin
      .from("families")
      .select("id, illam_name, head_name, village, joined_at, is_duplicate_flagged")
      .eq("upasabha_id", upa.id)
      .eq("status", "pending")
      .order("joined_at", { ascending: false })
      .limit(5),
  ]);

  const stats = [
    { label: "Approved Members", value: totalMembers ?? 0, icon: CheckCircle, color: "text-green-600 bg-green-50", href: "members" },
    { label: "Pending Approvals", value: pendingFamilies ?? 0, icon: Clock, color: "text-amber-600 bg-amber-50", href: "members?filter=pending" },
    { label: "News Posts", value: newsCount ?? 0, icon: Newspaper, color: "text-sabha-600 bg-sabha-50", href: "news" },
    { label: "Events", value: eventsCount ?? 0, icon: CalendarDays, color: "text-blue-600 bg-blue-50", href: "events" },
    { label: "Job Listings", value: jobsCount ?? 0, icon: Briefcase, color: "text-purple-600 bg-purple-50", href: "jobs" },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{upa.name}</h1>
        <p className="text-sm text-gray-500">{upa.district} District · {upa.status}</p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map(({ label, value, icon: Icon, color, href }) => (
          <div key={label} className="relative card flex items-center gap-3 hover:border-sabha-200 transition-colors">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
            <Link href={`/upasabha/${slug}/admin/${href}`} className="absolute inset-0" aria-label={label} />
          </div>
        ))}
      </div>

      {/* Recent pending applications */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Pending Applications</h2>
          <Link href={`/upasabha/${slug}/admin/members`} className="text-sm font-medium text-sabha-700 hover:text-sabha-800">
            View all →
          </Link>
        </div>

        {!recentPending?.length ? (
          <p className="py-6 text-center text-sm text-gray-400">No pending applications</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentPending.map((f) => (
              <li key={f.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
                    {f.illam_name}
                    {f.is_duplicate_flagged && (
                      <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-[10px] font-bold text-yellow-700">DUPLICATE?</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">{f.head_name} · {f.village} · {formatDate(f.joined_at)}</p>
                </div>
                <Link
                  href={`/upasabha/${slug}/admin/members/${f.id}`}
                  className="text-sm font-medium text-sabha-700 hover:text-sabha-800"
                >
                  Review →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

    </div>
  );
}
