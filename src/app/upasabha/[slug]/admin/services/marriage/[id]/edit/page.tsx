"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

type Sibling = { name: string; gender: string; married: boolean };

export default function EditMarriageListingPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState({
    gender: "male", dob: "", gotra: "", qualification: "", profession: "",
    about: "", time_of_birth: "", place_of_birth: "", birth_nakshatra: "",
    partner_expectation: "", father_name: "", father_profession: "",
    mother_name: "", mother_illam: "", jataka_url: "", is_visible_to_all: false, is_active: true,
  });
  const [siblings, setSiblings] = useState<Sibling[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("marriage_listings").select("*").eq("id", id).single();
      if (data) {
        const d = data as Record<string, unknown>;
        setForm({
          gender: (d.gender as string) ?? "male",
          dob: (d.dob as string) ?? "",
          gotra: (d.gotra as string) ?? "",
          qualification: (d.qualification as string) ?? "",
          profession: (d.profession as string) ?? "",
          about: (d.about as string) ?? "",
          time_of_birth: (d.time_of_birth as string) ?? "",
          place_of_birth: (d.place_of_birth as string) ?? "",
          birth_nakshatra: (d.birth_nakshatra as string) ?? "",
          partner_expectation: (d.partner_expectation as string) ?? "",
          father_name: (d.father_name as string) ?? "",
          father_profession: (d.father_profession as string) ?? "",
          mother_name: (d.mother_name as string) ?? "",
          mother_illam: (d.mother_illam as string) ?? "",
          jataka_url: (d.jataka_url as string) ?? "",
          is_visible_to_all: (d.is_visible_to_all as boolean) ?? false,
          is_active: (d.is_active as boolean) ?? true,
        });
        if (Array.isArray(d.siblings)) setSiblings(d.siblings as Sibling[]);
      }
      setFetching(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function addSibling() { setSiblings(s => [...s, { name: "", gender: "male", married: false }]); }
  function removeSibling(i: number) { setSiblings(s => s.filter((_, idx) => idx !== i)); }
  function updateSibling(i: number, field: keyof Sibling, value: string | boolean) {
    setSiblings(s => s.map((sib, idx) => idx === i ? { ...sib, [field]: value } : sib));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/upasabha/marriage/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...form, siblings }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Listing updated");
    router.push(`/upasabha/${slug}/admin/services/marriage`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/services/marriage`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Marriage
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit Listing</span>
      </div>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Marriage Listing</h1>
        <form onSubmit={submit} className="space-y-6">
          {/* Basic details */}
          <div className="card space-y-5">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Basic Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Gender <span className="text-red-500">*</span></label>
                <select className="input-field" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="label">Date of Birth</label>
                <input type="date" className="input-field" value={form.dob} onChange={e => setForm(f => ({ ...f, dob: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">Time of Birth</label>
                <input type="time" className="input-field" value={form.time_of_birth} onChange={e => setForm(f => ({ ...f, time_of_birth: e.target.value }))} />
              </div>
              <div>
                <label className="label">Place of Birth</label>
                <input className="input-field" placeholder="Village / Town" value={form.place_of_birth} onChange={e => setForm(f => ({ ...f, place_of_birth: e.target.value }))} />
              </div>
              <div>
                <label className="label">Birth Nakshatra</label>
                <input className="input-field" placeholder="e.g. Rohini" value={form.birth_nakshatra} onChange={e => setForm(f => ({ ...f, birth_nakshatra: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Gotra</label>
                <input className="input-field" value={form.gotra} onChange={e => setForm(f => ({ ...f, gotra: e.target.value }))} />
              </div>
              <div>
                <label className="label">Qualification</label>
                <input className="input-field" value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Profession</label>
              <input className="input-field" value={form.profession} onChange={e => setForm(f => ({ ...f, profession: e.target.value }))} />
            </div>
            <div>
              <label className="label">About</label>
              <textarea className="input-field min-h-24 resize-y" value={form.about} onChange={e => setForm(f => ({ ...f, about: e.target.value }))} />
            </div>
          </div>

          {/* Family details */}
          <div className="card space-y-5">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Family Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Father&apos;s Name</label>
                <input className="input-field" value={form.father_name} onChange={e => setForm(f => ({ ...f, father_name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Father&apos;s Profession</label>
                <input className="input-field" value={form.father_profession} onChange={e => setForm(f => ({ ...f, father_profession: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Mother&apos;s Name</label>
                <input className="input-field" value={form.mother_name} onChange={e => setForm(f => ({ ...f, mother_name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Mother&apos;s Illam</label>
                <input className="input-field" value={form.mother_illam} onChange={e => setForm(f => ({ ...f, mother_illam: e.target.value }))} />
              </div>
            </div>

            {/* Siblings */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="label mb-0">Siblings</label>
                <button type="button" onClick={addSibling} className="flex items-center gap-1 text-xs text-sabha-600 hover:text-sabha-800 font-medium">
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {siblings.length === 0 ? (
                <p className="text-xs text-gray-400">No siblings added.</p>
              ) : (
                <div className="space-y-2">
                  {siblings.map((sib, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input className="input-field flex-1" placeholder="Name" value={sib.name} onChange={e => updateSibling(i, "name", e.target.value)} />
                      <select className="input-field w-28" value={sib.gender} onChange={e => updateSibling(i, "gender", e.target.value)}>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <label className="flex items-center gap-1 text-sm text-gray-600 whitespace-nowrap">
                        <input type="checkbox" checked={sib.married} onChange={e => updateSibling(i, "married", e.target.checked)} />
                        Married
                      </label>
                      <button type="button" onClick={() => removeSibling(i)} className="text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Partner expectations */}
          <div className="card space-y-5">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Partner Expectations</h2>
            <div>
              <label className="label">Partner Expectation</label>
              <textarea className="input-field min-h-24 resize-y" value={form.partner_expectation} onChange={e => setForm(f => ({ ...f, partner_expectation: e.target.value }))} />
            </div>
            <div>
              <label className="label">Jataka (Horoscope) URL</label>
              <input className="input-field" placeholder="Link to PDF or image" value={form.jataka_url} onChange={e => setForm(f => ({ ...f, jataka_url: e.target.value }))} />
            </div>
          </div>

          {/* Visibility */}
          <div className="card space-y-4">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Visibility</h2>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600"
                checked={form.is_visible_to_all} onChange={e => setForm(f => ({ ...f, is_visible_to_all: e.target.checked }))} />
              <span className="text-sm text-gray-700">Visible to members of all upasabhas (statewide)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600"
                checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
              <span className="text-sm text-gray-700">Listing is active</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/services/marriage`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
