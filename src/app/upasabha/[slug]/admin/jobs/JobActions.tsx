"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, Trash2, Eye, EyeOff, Pencil } from "lucide-react";

export default function JobActions({
  jobId,
  isPublished,
  slug,
}: {
  jobId: string;
  isPublished: boolean;
  slug: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      if (!isPublished) {
        // Publishing: use the dedicated publish route that triggers WhatsApp alerts
        const res = await fetch("/api/jobs/publish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ job_id: jobId }),
        });
        const json = await res.json() as { ok: boolean; whatsapp_sent?: number; recipients_matched?: number };
        if (res.ok && json.ok) {
          const alertMsg =
            json.recipients_matched && json.recipients_matched > 0
              ? `Job published — WhatsApp alerts sent to ${json.whatsapp_sent} matched member${json.whatsapp_sent !== 1 ? "s" : ""}`
              : "Job published — no matched members to notify";
          toast.success(alertMsg);
        } else {
          toast.error("Could not publish job");
        }
      } else {
        // Unpublishing: simple PATCH
        await fetch("/api/upasabha/jobs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: jobId, is_published: false }),
        });
        toast.success("Job unpublished");
      }
      router.refresh();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function del() {
    if (!confirm("Delete this job listing? This cannot be undone.")) return;
    setLoading(true);
    await fetch(`/api/upasabha/jobs?id=${jobId}`, { method: "DELETE" });
    toast.success("Job deleted");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Link href={`/upasabha/${slug}/admin/jobs/${jobId}/edit`} className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50">
        <Pencil className="h-3 w-3" /> Edit
      </Link>
      <button
        onClick={toggle}
        disabled={loading}
        className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : isPublished ? (
          <EyeOff className="h-3 w-3" />
        ) : (
          <Eye className="h-3 w-3" />
        )}
        {isPublished ? "Unpublish" : "Publish"}
      </button>
      <button
        onClick={del}
        disabled={loading}
        className="flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
