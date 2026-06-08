"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Check, X, Loader2, Copy, CheckCheck, AlertTriangle, MessageCircle, RotateCcw } from "lucide-react";

interface Credentials {
  email: string;
  password: string;
}

interface Props {
  upasabhaId: string;
  upasabhaName?: string;
  presidentPhone?: string;
  /** When false, only the Approve button is shown (e.g. for suspended upasabhas). */
  showReject?: boolean;
  /** When true, shows a "Reinstate" button instead of the normal approve label. */
  isReinstate?: boolean;
  size?: "sm" | "md";
}

export default function ApproveRejectButtons({
  upasabhaId,
  upasabhaName = "this upasabha",
  presidentPhone,
  showReject = true,
  isReinstate = false,
  size = "sm",
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<null | "approve" | "reject">(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [copied, setCopied] = useState(false);

  // Rejection modal state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [sendWhatsApp, setSendWhatsApp] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  async function runApprove() {
    setPending("approve");
    try {
      const res = await fetch("/api/upasabha/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: upasabhaId, action: "approve" }),
      });
      const json = await res.json() as { ok: boolean; error?: string; credentials?: Credentials };
      if (!res.ok || !json.ok) { toast.error(json.error || "Action failed."); return; }
      if (json.credentials) {
        setCredentials(json.credentials);
      } else {
        toast.success("Upasabha reinstated.");
        router.refresh();
      }
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setPending(null);
    }
  }

  async function runReject() {
    setPending("reject");
    setShowRejectModal(false);
    try {
      const res = await fetch("/api/upasabha/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: upasabhaId,
          action: "reject",
          reason: rejectReason || undefined,
          send_whatsapp_warning: sendWhatsApp,
        }),
      });
      const json = await res.json() as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) { toast.error(json.error || "Action failed."); return; }
      toast.success("Upasabha registration rejected.");
      router.refresh();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setPending(null);
      setRejectReason("");
      setSendWhatsApp(false);
    }
  }

  function copyCredentials(creds: Credentials) {
    const text = `Email: ${creds.email}\nPassword: ${creds.password}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // ── Credentials box (shown after successful approval) ──────────────────
  if (credentials) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Check className="h-4 w-4" />
          </span>
          <div>
            <p className="font-semibold text-emerald-900">Upasabha approved successfully.</p>
            <p className="mt-0.5 text-sm text-emerald-700">
              Admin portal login credentials:
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-white p-4 font-mono text-sm space-y-1.5">
          <p className="text-gray-700"><span className="text-gray-400">Email: </span><strong>{credentials.email}</strong></p>
          <p className="text-gray-700"><span className="text-gray-400">Password: </span><strong>{credentials.password}</strong></p>
        </div>
        <p className="text-xs text-emerald-700">
          Share these with the upasabha secretary. They can change the password after first login.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => copyCredentials(credentials)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
            {copied ? <><CheckCheck className="h-4 w-4" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy credentials</>}
          </button>
          <button type="button" onClick={() => { setCredentials(null); router.refresh(); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
            Done
          </button>
        </div>
      </div>
    );
  }

  const pad = size === "md" ? "px-4 py-2.5" : "px-3 py-1.5 text-sm";

  return (
    <>
      {/* ── Rejection Confirmation Modal ─────────────────────────────── */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-start gap-4 p-6 border-b border-gray-100">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Reject upasabha registration?</h2>
                <p className="mt-1 text-sm text-gray-500">
                  <strong>{upasabhaName}</strong> will be marked as rejected. Their registration data
                  is preserved and can be reinstated later if needed.
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {/* Reason */}
              <div>
                <label className="label">Reason for rejection <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea
                  className="input-field min-h-20 resize-none"
                  placeholder="e.g. Incomplete information, duplicate registration…"
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                />
              </div>

              {/* WhatsApp warning option */}
              {presidentPhone && (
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
                      Send WhatsApp notice to president
                    </span>
                    <span className="text-xs text-gray-500 mt-0.5 block">
                      A polite message will be sent to +91 {presidentPhone} informing
                      them of the rejection.
                    </span>
                  </div>
                </label>
              )}

              <p className="text-xs text-gray-400 flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                You can reinstate this upasabha at any time from the detail page.
              </p>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 pb-6">
              <button
                type="button"
                onClick={() => { setShowRejectModal(false); setRejectReason(""); setSendWhatsApp(false); }}
                className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={runReject}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Action Buttons ─────────────────────────────────────────────── */}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending !== null}
          onClick={runApprove}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 ${pad}`}
        >
          {pending === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : isReinstate ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {isReinstate ? "Reinstate" : "Approve"}
        </button>

        {showReject && (
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => setShowRejectModal(true)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white font-semibold text-gray-700 transition hover:bg-red-50 hover:border-red-300 hover:text-red-700 disabled:opacity-60 ${pad}`}
          >
            {pending === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            Reject
          </button>
        )}
      </div>
    </>
  );
}
