"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

export default function EditPoojariPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState({ name: "", specialisation: "", service_type: "both", phone: "", availability: "", is_public: false, is_active: true });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("poojari_listings").select("name,specialisation,service_type,phone,availability,is_public,is_active").eq("id", id).single();
      if (data) setForm({
        name: data.name ?? "", specialisation: data.specialisation ?? "",
        service_type: data.service_type ?? "both", phone: data.phone ?? "",
        availability: data.availability ?? "", is_public: data.is_public ?? false, is_active: data.is_active ?? true,
      });
      setFetching(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Name is required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/poojari", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...form }) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Poojari updated");
    router.push(`/upasabha/${slug}/admin/services/poojari`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/services/poojari`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Poojari</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit</span>
      </div>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Poojari</h1>
        <form onSubmit={submit} className="card space-y-5">
          <div>
            <label className="label">Full Name <span className="text-red-500">*</span></label>
            <input className="input-field" placeholder="Poojari's name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label className="label">Specialisation</label>
            <input className="input-field" placeholder="e.g. Homams, Weddings" value={form.specialisation} onChange={e => setForm(f => ({ ...f, specialisation: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Service Type</label>
              <select className="input-field" value={form.service_type} onChange={e => setForm(f => ({ ...f, service_type: e.target.value }))}>
                <option value="both">Temple & Home</option>
                <option value="temple">Temple only</option>
                <option value="home">Home only</option>
              </select>
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input-field" placeholder="10-digit mobile" inputMode="numeric" maxLength={10} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, "") }))} />
            </div>
          </div>
          <div>
            <label className="label">Availability</label>
            <input className="input-field" placeholder="e.g. Weekends, All days" value={form.availability} onChange={e => setForm(f => ({ ...f, availability: e.target.value }))} />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_public} onChange={e => setForm(f => ({ ...f, is_public: e.target.checked }))} />
              Visible to public
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/services/poojari`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
