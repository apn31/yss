import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import MembershipCard from "@/components/ui/MembershipCard";
import Link from "next/link";
import { CalendarDays, Newspaper, Clock, CheckCircle2, Users, ArrowRight, Briefcase, Heart, BookUser } from "lucide-react";
import type { Family, Member, Upasabha } from "@/types";

export default async function MemberDashboard() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  const { data: family } = await admin
    .from("families")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  // No family — prompt to register.
  if (!family) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sabha-100 text-sabha-700">
          <Users className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">No membership found</h1>
        <p className="max-w-sm text-sm text-gray-500">
          You have not registered your family with any upasabha yet. Find your upasabha and register.
        </p>
        <Link href="/upasabhas" className="btn-primary">
          Find your Upasabha
        </Link>
      </div>
    );
  }

  // Pending / rejected / suspended family.
  if (family.status !== "approved") {
    const messages: Record<string, string> = {
      pending: "Your membership application is pending review by the upasabha admin.",
      rejected: "Your membership application was not approved. Please contact your upasabha admin for more information.",
      suspended: "Your membership is currently suspended. Please contact your upasabha admin.",
    };

    const icons: Record<string, React.ReactNode> = {
      pending: <Clock className="h-8 w-8 text-amber-600" />,
      rejected: <CheckCircle2 className="h-8 w-8 text-red-500" />,
      suspended: <CheckCircle2 className="h-8 w-8 text-gray-500" />,
    };

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100">
          {icons[family.status]}
        </div>
        <h1 className="text-xl font-bold text-gray-900 capitalize">
          Application {family.status}
        </h1>
        <p className="max-w-sm text-sm text-gray-500">
          {messages[family.status]}
        </p>
      </div>
    );
  }

  // Approved family — load full data.
  const today = new Date().toISOString().split("T")[0];
  const [membersRes, upaRes, newsCountRes, eventsCountRes] = await Promise.all([
    admin.from("members").select("*").eq("family_id", family.id),
    admin.from("upasabhas").select("*").eq("id", family.upasabha_id).single(),
    admin.from("news").select("id", { count: "exact", head: true }).eq("upasabha_id", family.upasabha_id).eq("is_published", true),
    admin.from("events").select("id", { count: "exact", head: true }).eq("upasabha_id", family.upasabha_id).eq("is_published", true).gte("date", today),
  ]);

  const members = (membersRes.data ?? []) as Member[];
  const upa = upaRes.data as Upasabha;
  const newsCount = newsCountRes.count ?? 0;
  const eventsCount = eventsCountRes.count ?? 0;

  const headMember = members.find((m) => m.is_head) ?? members[0];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{family.illam_name} Illam</h1>
        <p className="text-sm text-gray-500">{upa.name}, {upa.district}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Membership card */}
        {headMember && (
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
              Your Membership Card
            </p>
            <MembershipCard
              member={headMember}
              family={family as Pick<Family, "illam_name" | "gotra" | "village">}
              upasabha={upa}
            />
          </div>
        )}

        {/* Family members summary */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Family Members</h2>
            <Link href="/member/family" className="text-sm font-medium text-sabha-700">
              View all <ArrowRight className="inline h-3 w-3" />
            </Link>
          </div>
          {!members.length ? (
            <p className="py-4 text-sm text-gray-400">No members found.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {members.slice(0, 4).map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-gray-900">
                      {m.name}
                      {m.is_head && (
                        <span className="ml-2 rounded bg-sabha-100 px-1.5 py-0.5 text-[10px] font-bold text-sabha-700">
                          HEAD
                        </span>
                      )}
                    </p>
                    {m.profession && <p className="text-xs text-gray-400">{m.profession}</p>}
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    m.status === "approved"
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {m.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          { href: "/member/notices", label: "Notices", icon: Newspaper, count: newsCount, color: "bg-sabha-50 text-sabha-600" },
          { href: "/member/events", label: "Events", icon: CalendarDays, count: eventsCount, color: "bg-blue-50 text-blue-600" },
          { href: "/member/jobs", label: "Jobs", icon: Briefcase, count: null, color: "bg-green-50 text-green-600" },
          { href: "/member/marriage", label: "Marriage", icon: Heart, count: null, color: "bg-pink-50 text-pink-600" },
          { href: "/member/poojari", label: "Poojari", icon: BookUser, count: null, color: "bg-amber-50 text-amber-600" },
          { href: "/member/gallery", label: "Gallery", icon: ArrowRight, count: null, color: "bg-purple-50 text-purple-600" },
        ].map(({ href, label, icon: Icon, count, color }) => (
          <Link key={href} href={href} className="card flex items-center gap-3 hover:border-sabha-200 transition-colors">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-gray-700">{label}</p>
              {count !== null && <p className="text-xs text-gray-400">{count} item{count !== 1 ? "s" : ""}</p>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
