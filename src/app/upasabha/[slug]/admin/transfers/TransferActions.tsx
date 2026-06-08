"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";

export default function TransferActions({ transferId }: { transferId: string }) {
  const router = useRouter();
  const [acting, setActing] = useState<"accept" | "reject" | null>(null);

  async function respond(action: "accept" | "reject") {
    setActing(action);
    const res = await fetch("/api/member/transfer", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transfer_id: transferId, action }) });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error ?? "Failed"); setActing(null); return; }
    toast.success(action === "accept" ? "Transfer accepted" : "Transfer rejected");
    router.refresh();
    setActing(null);
  }

  return (
    <div className="flex gap-2 justify-end">
      <button onClick={() => respond("accept")} disabled={!!acting} className="rounded bg-green-600 px-2 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50">
        {acting === "accept" ? <Loader2 className="h-3 w-3 animate-spin" /> : "Accept"}
      </button>
      <button onClick={() => respond("reject")} disabled={!!acting} className="rounded border border-red-300 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
        Reject
      </button>
    </div>
  );
}
