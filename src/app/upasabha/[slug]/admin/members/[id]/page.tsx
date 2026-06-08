"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Pencil } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import type { Family, Member } from "@/types";
import FamilyActions from "@/components/admin/FamilyActions";

type FamilyDetail = Family & { members: Member[] };

export default function MemberDetailPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const supabase = createBrowserClient();

  const [family, setFamily] = useState<FamilyDetail | null>(null);
  const [upasabhaName, setUpasabhaName] = useState("");
  const [headPhone, setHeadPhone] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("families")
      .select("*, members(*), upasabha:upasabhas(name)")
      .eq("id", id)
      .single();

    if (data) {
      const { upasabha, ...fam } = data as FamilyDetail & { upasabha: { name: string } };
      setFamily(fam);
      setUpasabhaName(upasabha?.name ?? "");
      // Find head member phone for WhatsApp warning
      const head = (fam.members ?? []).find((m: Member) => m.is_head);
      setHeadPhone(head?.phone ?? undefined);
    }
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sabha-200 border-t-sabha-600" />
      </div>
    );
  }

  if (!family) {
    return (
      <div className="p-6 text-center text-gray-400">Family not found.</div>
    );
  }

  const statusColor: Record<string, string> = {
    pending:   "bg-amber-100 text-amber-700 border-amber-200",
    approved:  "bg-green-100 text-green-700 border-green-200",
    rejected:  "bg-red-100 text-red-700 border-red-200",
    suspended: "bg-gray-100 text-gray-700 border-gray-200",
  };

  const memberStatusColor: Record<string, string> = {
    pending:  "badge-pending",
    approved: "badge-active",
    rejected: "badge-suspended",
  };

  return (
    <div className="mx-auto max-w-3xl p-6 space-y-6">
      <Link
        href={`/upasabha/${slug}/admin/members`}
        className="inline-flex items-center gap-1 text-sm font-medium text-sabha-700 hover:text-sabha-800"
      >
        <ArrowLeft className="h-4 w-4" /> Back to members
      </Link>

      {/* Family header */}
      <div className="card">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{family.illam_name} Illam</h1>
            <p className="text-sm text-gray-500 mt-0.5">Head: {family.head_name} · {upasabhaName}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href={`/upasabha/${slug}/admin/members/${family.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Link>
            <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusColor[family.status] ?? ""}`}>
              {family.status}
            </span>
          </div>
        </div>

        {family.is_duplicate_flagged && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
            <AlertTriangle className="h-4 w-4 shrink-0 text-yellow-600 mt-0.5" />
            <p className="text-sm text-yellow-800">
              A family with a similar illam name, village, and head name already exists in the approved list.
              Please verify this is not a duplicate before approving.
            </p>
          </div>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div><dt className="text-gray-400 text-xs">Gotra</dt><dd className="font-medium">{family.gotra}</dd></div>
          <div><dt className="text-gray-400 text-xs">Village</dt><dd className="font-medium">{family.village}</dd></div>
          <div><dt className="text-gray-400 text-xs">Pincode</dt><dd className="font-medium">{family.pincode}</dd></div>
          <div><dt className="text-gray-400 text-xs">Applied</dt><dd className="font-medium">{formatDate(family.joined_at)}</dd></div>
          <div className="col-span-2"><dt className="text-gray-400 text-xs">Address</dt><dd className="font-medium">{family.address}</dd></div>
        </dl>
      </div>

      {/* Members */}
      <div className="card">
        <h2 className="mb-4 text-base font-bold text-gray-900">
          Family Members ({family.members?.length ?? 0})
        </h2>
        {!family.members?.length ? (
          <p className="text-sm text-gray-400">No member records found.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {family.members.map((m) => (
              <li key={m.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-gray-900">
                    {m.name}
                    {m.is_head && (
                      <span className="ml-2 rounded-full bg-sabha-100 px-2 py-0.5 text-[10px] font-semibold text-sabha-700">
                        HEAD
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {[m.gender, m.dob && `DOB ${m.dob}`, m.qualification, m.profession]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {(m.phone || m.email) && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      {m.phone} {m.email && `· ${m.email}`}
                    </p>
                  )}
                  {m.member_id && (
                    <p className="mt-1 font-mono text-xs text-sabha-600">{m.member_id}</p>
                  )}
                </div>
                <span className={`badge shrink-0 ${memberStatusColor[m.status] ?? "badge-pending"}`}>
                  {m.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="card">
        <h2 className="text-base font-bold text-gray-900">Actions</h2>

        {family.status === "pending" && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              Approving will generate member IDs for all family members and grant them portal access.
            </p>
            <div className="mt-4">
              <FamilyActions
                familyId={family.id}
                familyName={family.illam_name}
                headPhone={headPhone}
              />
            </div>
          </>
        )}

        {family.status === "rejected" && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              This application was rejected. All data is preserved. Reinstate to move it back to
              pending for review.
            </p>
            <div className="mt-4">
              <FamilyActions
                familyId={family.id}
                familyName={family.illam_name}
                isRejected
              />
            </div>
          </>
        )}

        {family.status === "approved" && (
          <p className="mt-1 text-sm text-gray-500">
            This family is approved and active. No further action needed.
          </p>
        )}

        {family.status === "suspended" && (
          <p className="mt-1 text-sm text-gray-500">
            This family is suspended. Contact the state admin to reinstate.
          </p>
        )}
      </div>
    </div>
  );
}
