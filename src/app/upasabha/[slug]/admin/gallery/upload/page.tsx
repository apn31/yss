"use client";
import { useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft, UploadCloud, X } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

interface Preview { file: File; previewUrl: string; caption: string; eventName: string; takenAt: string }

export default function GalleryUploadPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFiles(files: FileList) {
    const newPreviews: Preview[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) { toast.error(`${file.name} is not an image`); continue; }
      if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} exceeds 5 MB`); continue; }
      newPreviews.push({ file, previewUrl: URL.createObjectURL(file), caption: "", eventName: "", takenAt: "" });
    }
    setPreviews(p => [...p, ...newPreviews]);
  }

  function remove(i: number) {
    setPreviews(p => { URL.revokeObjectURL(p[i].previewUrl); return p.filter((_, idx) => idx !== i); });
  }

  function update(i: number, field: keyof Omit<Preview, "file" | "previewUrl">, value: string) {
    setPreviews(p => p.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (previews.length === 0) { toast.error("Select at least one photo"); return; }
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Not authenticated"); setLoading(false); return; }
    const { data: adminRow } = await supabase.from("admin_users").select("upasabha_id").eq("user_id", user.id).single();

    let successCount = 0;
    for (const preview of previews) {
      const ext = preview.file.name.split(".").pop() ?? "jpg";
      const path = `gallery/${adminRow?.upasabha_id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("yss-public").upload(path, preview.file, { upsert: false });
      if (uploadErr) { toast.error(`Failed to upload ${preview.file.name}`); continue; }
      const { data: urlData } = supabase.storage.from("yss-public").getPublicUrl(path);

      const res = await fetch("/api/upasabha/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: urlData.publicUrl, caption: preview.caption || null, event_name: preview.eventName || null, taken_at: preview.takenAt || null }),
      });
      if (res.ok) successCount++;
      else toast.error(`Failed to save ${preview.file.name}`);
    }

    setLoading(false);
    if (successCount > 0) {
      toast.success(`${successCount} photo${successCount > 1 ? "s" : ""} uploaded`);
      router.push(`/upasabha/${slug}/admin/gallery`);
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/gallery`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Gallery
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Upload Photos</span>
      </div>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Upload Photos</h1>
        <form onSubmit={submit} className="space-y-6">
          {/* Drop zone */}
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); }}
            onDrop={e => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 py-12 hover:border-sabha-400 hover:bg-sabha-50 transition-colors"
          >
            <UploadCloud className="h-10 w-10 text-gray-400 mb-3" />
            <p className="text-sm font-medium text-gray-700">Click or drag photos here</p>
            <p className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP — max 5 MB each</p>
            <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => { if (e.target.files) handleFiles(e.target.files); }} />
          </div>

          {previews.length > 0 && (
            <div className="space-y-4">
              {previews.map((p, i) => (
                <div key={i} className="card flex gap-4">
                  <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.previewUrl} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => remove(i)} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex-1 space-y-2">
                    <input className="input-field" placeholder="Caption (optional)" value={p.caption} onChange={e => update(i, "caption", e.target.value)} />
                    <input className="input-field" placeholder="Event name (optional)" value={p.eventName} onChange={e => update(i, "eventName", e.target.value)} />
                    <input type="date" className="input-field" value={p.takenAt} onChange={e => update(i, "takenAt", e.target.value)} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/gallery`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading || previews.length === 0} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : `Upload ${previews.length > 0 ? previews.length : ""} Photo${previews.length !== 1 ? "s" : ""}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
