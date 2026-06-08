"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, CheckCircle, XCircle, AlertTriangle, MessageCircle, RotateCcw } from "lucide-react";

interface Props {
  familyId: string;
  familyName?: string;
  headPhone?: string;
  /** Show reinstate button instead of approve+reject (for rejected families). */
  isRejected?: boolean;
}

export default function FamilyActions({
  familyId,
  familyName = "this family",
  headPhone,
  isRejected = false,
}: Props) {
  const router = useRouter();
  const [acting, setActing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [sendWhatsApp, setSendWhatsApp] = useState(false);
  const [reason, setReason] = useState("");

  async function act(action: "approve" | "reject" | "reinstate") {
    setActing(true);
    try {
      const res = await fetch("/api/member/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          family_id: familyId,
          action,
          reason: reason || undefined,
          send_whatsapp_warning: action === "reject" ? sendWhatsApp : false,
        }),
      });
      const json = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Action failed");
        return;
      }
      toast.success(
        action === "approve" ? "Family approved" :
        action === "reinstate" ? "Family reinstated" :
        "Application rejected"
      );
      router.refresh();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setActing(false);
      setShowRejectModal(false);
      setReason("");
      setSendWhatsApp(false);
    }
  }

  if (isRejected) {
    return (
      <button
        onClick={() => act("reinstate")}
        disabled={acting}
        className="flex items-center gap-1 rounded-md bg-sabha-600 px-2 py-1 text-xs font-semibold text-white hover:bg-sabha-700 disabled:opacity-50"
      >
        {acting ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
        Reinstate
      </button>
    );
  }

  if (showRejectModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start gap-4 p-6 border-b border-gray-100">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Reject family application?</h2>
              <p className="mt-1 text-sm text-gray-500">
                <strong>{familyName}</strong>&apos;s application will be rejected. Their data is
                preserved and can be reinstated later.
              </p>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="label">Reason <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                className="input-field min-h-20 resize-none"
                placeholder="e.g. Incomplete details, duplicate registration…"
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
            </div>
            {headPhone && (
              <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-gray-200 p-4 hover:border-sabha-300 hover:bg-sabha-50 transition">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-sabha-600"
                  checked={sendWhatsApp}
                  onChange={e => setSendWhatsApp(e.target.checked)}
                />
                <div>
                  <span className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                    <MessageCircle className="h-4 w-4 text-green-600" />
                    Send WhatsApp notice to head of family
                  </span>
                  <span className="text-xs text-gray-500 mt-0.5 block">
                    A message will be sent to +91 {headPhone} informing them of the rejection.
                  </span>
                </div>
              </label>
            )}
            <p className="text-xs text-gray-400 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              You can reinstate this family at any time.
            </p>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button
              onClick={() => { setShowRejectModal(false); setReason(""); setSendWhatsApp(false); }}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => act("reject")}
              disabled={acting}
              className="flex-1 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {acting ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Confirm Rejection"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => act("approve")}
        disabled={acting}
        className="flex items-center gap-1 rounded-md bg-green-600 px-2 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
      >
        {acting ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
        Approve
      </button>
      <button
        onClick={() => setShowRejectModal(true)}
        disabled={acting}
        className="flex items-center gap-1 rounded-md border border-red-300 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        <XCircle className="h-3 w-3" /> Reject
      </button>
    </div>
  );
}
