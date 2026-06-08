"use client";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeftRight } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

type FamilyOption = { id: string; illam_name: string; head_name: string };
type UpaOption = { id: string; name: string; district: string };

export default function InitiateTransfer({ upasabhaId }: { upasabhaId: string }) {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [families, setFamilies] = useState<FamilyOption[]>([]);
  const [upasabhas, setUpasabhas] = useState<UpaOption[]>([]);
  const [form, setForm] = useState({ family_id: "", to_upasabha_id: "", reason: "" });

  useEffect(() => {
    if (!open) return;
    Promise.all([
      supabase.from("families").select("id, illam_name, head_name").eq("upasabha_id", upasabhaId).eq("status", "approved").order("illam_name"),
      supabase.from("upasabhas").select("id, name, district").in("status", ["approved", "active"]).neq("id", upasabhaId).order("name"),
    ]).then(([f, u]) => { setFamilies(f.data ?? []); setUpasabhas(u.data ?? []); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.family_id || !form.to_upasabha_id) { toast.error("Select family and destination upasabha"); return; }
    setLoading(true);
    const res = await fetch("/api/member/transfer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed"); return; }
    toast.success("Transfer request initiated");
    setOpen(false);
    router.refresh();
  }

  if (!open) return (
    <button onClick={() => setOpen(true)} className="btn-secondary gap-2"><ArrowLeftRight className="h-4 w-4" /> Initiate Transfer</button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-5 text-lg font-bold text-gray-900">Initiate Family Transfer</h2>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Family to Transfer</label>
            <select className="input-field" value={form.family_id} onChange={e => setForm(f => ({ ...f, family_id: e.target.value }))}>
              <option value="">Select family…</option>
              {families.map(fam => <option key={fam.id} value={fam.id}>{fam.illam_name} — {fam.head_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Destination Upasabha</label>
            <select className="input-field" value={form.to_upasabha_id} onChange={e => setForm(f => ({ ...f, to_upasabha_id: e.target.value }))}>
              <option value="">Select upasabha…</option>
              {upasabhas.map(u => <option key={u.id} value={u.id}>{u.name} — {u.district}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Reason</label>
            <input className="input-field" placeholder="Relocation, marriage, etc." value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
