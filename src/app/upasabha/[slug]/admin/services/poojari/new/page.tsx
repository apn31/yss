"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";

export default function NewPoojariPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", specialisation: "", service_type: "both", phone: "", availability: "", is_public: false, is_active: true });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Name is required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/poojari", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Poojari added to directory");
    router.push(`/upasabha/${slug}/admin/services/poojari`);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/services/poojari`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Poojari</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Add Poojari</span>
      </div>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Add Poojari</h1>
        <form onSubmit={submit} className="card space-y-5">
          <div>
            <label className="label">Full Name <span className="text-red-500">*</span></label>
            <input className="input-field" placeholder="Poojari's name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label className="label">Specialisation</label>
            <input className="input-field" placeholder="e.g. Homams, Weddings, Temple poojas" value={form.specialisation} onChange={e => setForm(f => ({ ...f, specialisation: e.target.value }))} />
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
            <input className="input-field" placeholder="e.g. Weekends, All days, Call to confirm" value={form.availability} onChange={e => setForm(f => ({ ...f, availability: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_public} onChange={e => setForm(f => ({ ...f, is_public: e.target.checked }))} />
            Visible to public (not just members)
          </label>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/services/poojari`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Add to Directory"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
