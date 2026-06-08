"use client";
import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
import type { Family, Member } from "@/types";

type FamilyWithMembers = Family & { members: Member[] };

export default function EditMemberPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [family, setFamily] = useState<FamilyWithMembers | null>(null);
  const [familyForm, setFamilyForm] = useState({ illam_name: "", head_name: "", gotra: "", village: "", address: "", pincode: "" });
  const [memberForms, setMemberForms] = useState<Array<{
    id: string; name: string; dob: string; gender: string; phone: string;
    email: string; qualification: string; profession: string; is_head: boolean;
  }>>([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from("families").select("*, members(*)").eq("id", id).single();
    if (data) {
      const d = data as FamilyWithMembers;
      setFamily(d);
      setFamilyForm({ illam_name: d.illam_name ?? "", head_name: d.head_name ?? "", gotra: d.gotra ?? "", village: d.village ?? "", address: d.address ?? "", pincode: d.pincode ?? "" });
      setMemberForms((d.members ?? []).map((m: Member) => ({
        id: m.id, name: m.name ?? "", dob: m.dob ?? "", gender: m.gender ?? "",
        phone: m.phone ?? "", email: m.email ?? "", qualification: m.qualification ?? "",
        profession: m.profession ?? "", is_head: m.is_head ?? false,
      })));
    }
    setFetching(false);
  }, [id, supabase]);

  useEffect(() => { load(); }, [load]);

  function updateMember(i: number, field: string, value: string | boolean) {
    setMemberForms(ms => ms.map((m, idx) => idx === i ? { ...m, [field]: value } : m));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyForm.illam_name.trim() || !familyForm.head_name.trim()) {
      toast.error("Illam name and head name are required");
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/upasabha/members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ family: familyForm, members: memberForms }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Family updated");
    router.push(`/upasabha/${slug}/admin/members/${id}`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;
  if (!family) return <div className="p-6 text-center text-gray-400">Family not found.</div>;

  return (
    <div className="mx-auto max-w-3xl p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/members/${id}`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit Family</span>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Edit Family — {family.illam_name} Illam</h1>

      <form onSubmit={submit} className="space-y-6">
        {/* Family details */}
        <div className="card space-y-5">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Family Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Illam Name <span className="text-red-500">*</span></label>
              <input className="input-field" value={familyForm.illam_name} onChange={e => setFamilyForm(f => ({ ...f, illam_name: e.target.value }))} />
            </div>
            <div>
              <label className="label">Head of Family <span className="text-red-500">*</span></label>
              <input className="input-field" value={familyForm.head_name} onChange={e => setFamilyForm(f => ({ ...f, head_name: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Gotra <span className="text-red-500">*</span></label>
              <input className="input-field" value={familyForm.gotra} onChange={e => setFamilyForm(f => ({ ...f, gotra: e.target.value }))} />
            </div>
            <div>
              <label className="label">Village <span className="text-red-500">*</span></label>
              <input className="input-field" value={familyForm.village} onChange={e => setFamilyForm(f => ({ ...f, village: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Address <span className="text-red-500">*</span></label>
            <textarea className="input-field min-h-16 resize-y" value={familyForm.address} onChange={e => setFamilyForm(f => ({ ...f, address: e.target.value }))} />
          </div>
          <div>
            <label className="label">Pincode <span className="text-red-500">*</span></label>
            <input className="input-field w-40" maxLength={6} value={familyForm.pincode} onChange={e => setFamilyForm(f => ({ ...f, pincode: e.target.value }))} />
          </div>
        </div>

        {/* Member records */}
        {memberForms.map((m, i) => (
          <div key={m.id} className="card space-y-4">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide flex items-center gap-2">
              Member {i + 1}
              {m.is_head && <span className="rounded-full bg-sabha-100 px-2 py-0.5 text-[10px] font-semibold text-sabha-700 normal-case">HEAD</span>}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Name <span className="text-red-500">*</span></label>
                <input className="input-field" value={m.name} onChange={e => updateMember(i, "name", e.target.value)} />
              </div>
              <div>
                <label className="label">Date of Birth</label>
                <input type="date" className="input-field" value={m.dob} onChange={e => updateMember(i, "dob", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Gender</label>
                <select className="input-field" value={m.gender} onChange={e => updateMember(i, "gender", e.target.value)}>
                  <option value="">Select…</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input-field" value={m.phone} onChange={e => updateMember(i, "phone", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input-field" value={m.email} onChange={e => updateMember(i, "email", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Qualification</label>
                <input className="input-field" value={m.qualification} onChange={e => updateMember(i, "qualification", e.target.value)} />
              </div>
              <div>
                <label className="label">Profession</label>
                <input className="input-field" value={m.profession} onChange={e => updateMember(i, "profession", e.target.value)} />
              </div>
            </div>
          </div>
        ))}

        <div className="flex gap-3 pt-2">
          <Link href={`/upasabha/${slug}/admin/members/${id}`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
