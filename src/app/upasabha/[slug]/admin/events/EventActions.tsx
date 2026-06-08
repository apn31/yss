"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, Trash2, Eye, EyeOff, Pencil, Users } from "lucide-react";

export default function EventActions({ eventId, isPublished, slug, requiresRsvp }: { eventId: string; isPublished: boolean; slug: string; requiresRsvp?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    await fetch("/api/upasabha/events", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: eventId, is_published: !isPublished }) });
    toast.success(isPublished ? "Unpublished" : "Published");
    router.refresh();
    setLoading(false);
  }

  async function del() {
    if (!confirm("Delete this event?")) return;
    setLoading(true);
    await fetch(`/api/upasabha/events?id=${eventId}`, { method: "DELETE" });
    toast.success("Deleted");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Link href={`/upasabha/${slug}/admin/events/${eventId}`} className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50">
        {requiresRsvp ? <><Users className="h-3 w-3" /> Registrations</> : "View"}
      </Link>
      <Link href={`/upasabha/${slug}/admin/events/${eventId}/edit`} className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50">
        <Pencil className="h-3 w-3" /> Edit
      </Link>
      <button onClick={toggle} disabled={loading} className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-50">
        {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : isPublished ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        {isPublished ? "Unpublish" : "Publish"}
      </button>
      <button onClick={del} disabled={loading} className="flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50">
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
