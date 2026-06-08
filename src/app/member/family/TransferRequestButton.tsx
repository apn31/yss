"use client";

import { useState, useEffect } from "react";
import { ArrowLeftRight, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

type Upasabha = { id: string; name: string; district: string };

interface Props {
  familyId: string;
  currentUpasabhaId: string | null;
}

export default function TransferRequestButton({ familyId, currentUpasabhaId }: Props) {
  const [open, setOpen] = useState(false);
  const [upasabhas, setUpasabhas] = useState<Upasabha[]>([]);
  const [toUpasabhaId, setToUpasabhaId] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/upasabhas/list")
      .then((r) => r.json())
      .then((data) => {
        const list = (Array.isArray(data) ? data : []) as Upasabha[];
        setUpasabhas(list.filter((u) => u.id !== currentUpasabhaId));
      })
      .catch(() => {});
  }, [open, currentUpasabhaId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!toUpasabhaId) { toast.error("Select a destination upasabha"); return; }
    setLoading(true);
    const res = await fetch("/api/member/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ family_id: familyId, to_upasabha_id: toUpasabhaId, reason }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to submit transfer request"); return; }
    toast.success("Transfer request submitted. The destination upasabha admin will review it.");
    setOpen(false);
    setToUpasabhaId("");
    setReason("");
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:border-sabha-300 hover:text-sabha-700 transition-colors"
      >
        <ArrowLeftRight className="h-4 w-4" />
        Request Transfer
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Request Upasabha Transfer</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-sm text-gray-500">
              Request to move your family to a different upasabha. The receiving admin must accept before the transfer takes effect.
            </p>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label">Destination Upasabha <span className="text-red-500">*</span></label>
                <select
                  className="input-field"
                  value={toUpasabhaId}
                  onChange={(e) => setToUpasabhaId(e.target.value)}
                >
                  <option value="">Select upasabha…</option>
                  {upasabhas.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} — {u.district}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Reason</label>
                <textarea
                  className="input-field min-h-20 resize-y"
                  placeholder="Brief reason for transfer (optional)…"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="btn-secondary flex-1 py-2.5 text-center">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn-primary flex-1 py-2.5">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</> : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
