"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, Trash2, ToggleLeft, ToggleRight, Pencil } from "lucide-react";

export default function PoojariActions({ poojariId, isActive, slug }: { poojariId: string; isActive: boolean; slug: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    await fetch("/api/upasabha/poojari", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: poojariId, is_active: !isActive }) });
    toast.success(isActive ? "Marked inactive" : "Marked active");
    router.refresh();
    setLoading(false);
  }

  async function del() {
    if (!confirm("Remove this poojari listing?")) return;
    setLoading(true);
    await fetch(`/api/upasabha/poojari?id=${poojariId}`, { method: "DELETE" });
    toast.success("Removed");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
      <Link href={`/upasabha/${slug}/admin/services/poojari/${poojariId}/edit`} className="flex items-center justify-center gap-1 rounded-md border border-gray-200 px-2 py-1.5 text-xs text-gray-600 hover:bg-gray-50">
        <Pencil className="h-3.5 w-3.5" />
      </Link>
      <button onClick={toggle} disabled={loading} className="flex flex-1 items-center justify-center gap-1 rounded-md border border-gray-200 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-50">
        {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : isActive ? <ToggleRight className="h-3.5 w-3.5 text-green-500" /> : <ToggleLeft className="h-3.5 w-3.5" />}
        {isActive ? "Deactivate" : "Activate"}
      </button>
      <button onClick={del} disabled={loading} className="rounded-md border border-red-200 px-2 py-1.5 text-xs text-red-500 hover:bg-red-50 disabled:opacity-50">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
