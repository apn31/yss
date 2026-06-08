"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function GalleryDeleteButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function del() {
    if (!confirm("Delete this photo?")) return;
    setLoading(true);
    const res = await fetch(`/api/upasabha/gallery?id=${itemId}`, { method: "DELETE" });
    if (res.ok) { toast.success("Photo deleted"); router.refresh(); }
    else toast.error("Failed to delete");
    setLoading(false);
  }

  return (
    <button onClick={del} disabled={loading}
      className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600 disabled:opacity-60">
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}
