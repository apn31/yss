import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type { Upasabha, Family, Member } from "@/types";
import { formatDate } from "@/lib/utils";
import { MapPin, Phone, Mail, Building2, GraduationCap, Briefcase } from "lucide-react";
import PreferencesForm from "./PreferencesForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  const { data: family } = await admin
    .from("families")
    .select("*, upasabha:upasabhas(name, district, president_name, phone, email, office_address)")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!family) redirect("/member/dashboard");

  const [headMemberRes, allMembersRes] = await Promise.all([
    admin.from("members").select("*").eq("family_id", family.id).eq("is_head", true).maybeSingle(),
    admin.from("members").select("*").eq("family_id", family.id).order("is_head", { ascending: false }),
  ]);
  const headMember = headMemberRes.data as Member | null;
  const allMembers = (allMembersRes.data ?? []) as Member[];

  const upasabha = (family.upasabha as unknown) as Pick<Upasabha, "name" | "district" | "president_name" | "phone" | "email" | "office_address"> | null;
  const fam = family as Family & { upasabha: unknown };

  const memberStatusBadge: Record<string, string> = {
    approved: "bg-green-100 text-green-700",
    pending:  "bg-amber-100 text-amber-700",
    rejected: "bg-red-100 text-red-700",
  };

  const statusColor: Record<string, string> = {
    approved:  "bg-green-100 text-green-700 border-green-200",
    pending:   "bg-amber-100 text-amber-700 border-amber-200",
    rejected:  "bg-red-100 text-red-700 border-red-200",
    suspended: "bg-gray-100 text-gray-700 border-gray-200",
  };

  return (
    <div className="space-y-6 p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

      {/* Family info */}
      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{fam.illam_name} Illam</h2>
            <p className="text-sm text-gray-500">Head: {fam.head_name}</p>
          </div>
          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusColor[fam.status] ?? ""}`}>
            {fam.status}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div><dt className="text-gray-400 text-xs">Gotra</dt><dd className="font-medium">{fam.gotra}</dd></div>
          <div><dt className="text-gray-400 text-xs">Village</dt><dd className="font-medium">{fam.village}</dd></div>
          <div><dt className="text-gray-400 text-xs">PIN Code</dt><dd className="font-medium">{fam.pincode}</dd></div>
          <div><dt className="text-gray-400 text-xs">Member since</dt><dd className="font-medium">{formatDate(fam.joined_at)}</dd></div>
          <div className="col-span-2"><dt className="text-gray-400 text-xs">Address</dt><dd className="font-medium">{fam.address}</dd></div>
        </dl>
      </div>

      {/* Upasabha info */}
      {upasabha && (
        <div className="card space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-sabha-500" />
            <h2 className="text-sm font-bold text-gray-800">Your Upasabha</h2>
          </div>
          <p className="font-semibold text-gray-900">{upasabha.name}</p>
          <div className="space-y-1.5 text-sm text-gray-500">
            <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {upasabha.district}</p>
            {upasabha.president_name && <p className="flex items-center gap-1.5"><span className="text-xs">President:</span> {upasabha.president_name}</p>}
            {upasabha.phone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {upasabha.phone}</p>}
            {upasabha.email && <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {upasabha.email}</p>}
          </div>
        </div>
      )}

      {/* Preferences — client component for interactivity */}
      <PreferencesForm
        familyId={fam.id}
        memberId={headMember?.id ?? null}
        familyPrefs={{
          marriage_portal_opted_in: fam.marriage_portal_opted_in ?? false,
          job_board_opted_in: fam.job_board_opted_in ?? false,
        }}
        memberPrefs={{
          whatsapp_opted_in:         headMember?.whatsapp_opted_in ?? true,
          job_notification_opted_in: (headMember as Member | null)?.job_notification_opted_in ?? true,
          job_search_active:         (headMember as Member | null)?.job_search_active ?? false,
          daily_digest_opted_in:     (headMember as Member | null)?.daily_digest_opted_in ?? false,
        }}
      />

      {/* Family members */}
      {allMembers.length > 0 && (
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-900">Family Members ({allMembers.length})</h2>
          <ul className="divide-y divide-gray-100">
            {allMembers.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-900">{m.name}</p>
                    {m.is_head && (
                      <span className="rounded bg-sabha-100 px-1.5 py-0.5 text-[10px] font-bold text-sabha-700">HEAD</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
                    {m.dob && <span>{formatDate(m.dob)}</span>}
                    {m.gender && <span className="capitalize">{m.gender}</span>}
                    {m.qualification && <span className="flex items-center gap-0.5"><GraduationCap className="h-3 w-3" />{m.qualification}</span>}
                    {m.profession && <span className="flex items-center gap-0.5"><Briefcase className="h-3 w-3" />{m.profession}</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-400">
                    {m.phone && <span className="flex items-center gap-0.5"><Phone className="h-3 w-3" />{m.phone}</span>}
                    {m.email && <span className="flex items-center gap-0.5"><Mail className="h-3 w-3" />{m.email}</span>}
                  </div>
                  {m.member_id && <p className="mt-1 font-mono text-xs text-sabha-600">{m.member_id}</p>}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${memberStatusBadge[m.status] ?? ""}`}>
                    {m.status}
                  </span>
                  <span className="text-[10px] text-gray-400">
                    WA: {m.whatsapp_opted_in ? "on" : "off"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
