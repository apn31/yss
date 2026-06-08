"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, X } from "lucide-react";
import toast from "react-hot-toast";

export default function RsvpAdminActions({ rsvpId, currentStatus }: { rsvpId: string; currentStatus: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "remove" | null>(null);

  async function act(action: "approve" | "remove") {
    setLoading(action);
    const res = await fetch("/api/upasabha/rsvp-admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rsvp_id: rsvpId, action }),
    });
    const json = await res.json();
    setLoading(null);
    if (!res.ok) { toast.error(json.error ?? "Failed"); return; }
    toast.success(action === "approve" ? "Registration approved" : "Registration removed");
    router.refresh();
  }

  if (currentStatus === "cancelled") return null;

  return (
    <div className="flex gap-1.5">
      {currentStatus !== "approved" && (
        <button
          onClick={() => act("approve")}
          disabled={loading !== null}
          className="flex items-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-60"
        >
          {loading === "approve" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
          Approve
        </button>
      )}
      <button
        onClick={() => act("remove")}
        disabled={loading !== null}
        className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
      >
        {loading === "remove" ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
        Remove
      </button>
    </div>
  );
}
