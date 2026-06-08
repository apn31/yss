import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import MembershipCard from "@/components/ui/MembershipCard";
import TransferRequestButton from "./TransferRequestButton";
import type { Member, Upasabha } from "@/types";
import { formatDate } from "@/lib/utils";
import { Phone, Mail } from "lucide-react";

export default async function FamilyPage() {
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

  if (!family) redirect("/member/dashboard");

  const [membersRes, upaRes] = await Promise.all([
    admin.from("members").select("*").eq("family_id", family.id).order("is_head", { ascending: false }),
    admin.from("upasabhas").select("name, district").eq("id", family.upasabha_id).single(),
  ]);

  const members = (membersRes.data ?? []) as Member[];
  const upa = upaRes.data as Pick<Upasabha, "name" | "district">;

  const familyForCard = {
    illam_name: family.illam_name,
    gotra: family.gotra,
    village: family.village,
  };

  const statusBadge: Record<string, string> = {
    approved: "bg-green-100 text-green-700",
    pending: "bg-amber-100 text-amber-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Family Members</h1>
          <p className="text-sm text-gray-500">
            {family.illam_name ? `${family.illam_name} Illam · ` : ""}{members.length} member{members.length !== 1 ? "s" : ""}
          </p>
        </div>
        {family.status === "approved" && (
          <TransferRequestButton familyId={family.id} currentUpasabhaId={family.upasabha_id} />
        )}
      </div>

      {!members.length ? (
        <p className="py-12 text-center text-sm text-gray-400">No members on record.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {members.map((m) => (
            <div key={m.id} className="card space-y-4">
              {/* Membership card for approved members */}
              {m.status === "approved" && upa ? (
                <MembershipCard member={m} family={familyForCard} upasabha={upa as Upasabha} />
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{m.name}</p>
                    {m.is_head && (
                      <span className="rounded bg-sabha-100 px-1.5 py-0.5 text-[10px] font-bold text-sabha-700">
                        HEAD
                      </span>
                    )}
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge[m.status] ?? ""}`}>
                    {m.status}
                  </span>
                </div>
              )}

              {/* Details */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-gray-100 pt-4 text-xs">
                {m.dob && <><dt className="text-gray-400">DOB</dt><dd>{formatDate(m.dob)}</dd></>}
                {m.gender && <><dt className="text-gray-400">Gender</dt><dd className="capitalize">{m.gender}</dd></>}
                {m.qualification && <><dt className="text-gray-400">Education</dt><dd>{m.qualification}</dd></>}
                {m.profession && <><dt className="text-gray-400">Profession</dt><dd>{m.profession}</dd></>}
              </dl>

              {(m.phone || m.email) && (
                <div className="flex gap-3 text-xs text-gray-500">
                  {m.phone && (
                    <a href={`tel:${m.phone}`} className="flex items-center gap-1 hover:text-sabha-700">
                      <Phone className="h-3 w-3" /> {m.phone}
                    </a>
                  )}
                  {m.email && (
                    <a href={`mailto:${m.email}`} className="flex items-center gap-1 hover:text-sabha-700">
                      <Mail className="h-3 w-3" /> {m.email}
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
