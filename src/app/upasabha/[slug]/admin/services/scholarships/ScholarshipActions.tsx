"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, Trash2, Pencil } from "lucide-react";

export default function ScholarshipActions({ scholarshipId, slug }: { scholarshipId: string; slug: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function del() {
    if (!confirm("Remove this scholarship announcement?")) return;
    setLoading(true);
    await fetch(`/api/upasabha/scholarships?id=${scholarshipId}`, { method: "DELETE" });
    toast.success("Removed");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="absolute right-3 top-3 flex gap-1.5">
      <Link href={`/upasabha/${slug}/admin/services/scholarships/${scholarshipId}/edit`} className="rounded-md border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50">
        <Pencil className="h-3.5 w-3.5" />
      </Link>
      <button onClick={del} disabled={loading} className="rounded-md border border-red-200 p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
