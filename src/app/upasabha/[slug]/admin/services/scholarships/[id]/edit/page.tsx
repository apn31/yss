"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

export default function EditScholarshipPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState({
    honoree_name: "", achievement: "", course: "", institution: "",
    upasabha_message: "", target_qualification: "", min_age: "", max_age: "",
    is_published: true,
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("scholarships")
        .select("honoree_name,achievement,course,institution,upasabha_message,target_qualification,min_age,max_age,is_published")
        .eq("id", id).single();
      if (data) setForm({
        honoree_name: (data as Record<string, unknown>).honoree_name as string ?? "",
        achievement: data.achievement ?? "",
        course: data.course ?? "", institution: data.institution ?? "",
        upasabha_message: (data as Record<string, unknown>).upasabha_message as string ?? "",
        target_qualification: (data as Record<string, unknown>).target_qualification as string ?? "",
        min_age: (data as Record<string, unknown>).min_age ? String((data as Record<string, unknown>).min_age) : "",
        max_age: (data as Record<string, unknown>).max_age ? String((data as Record<string, unknown>).max_age) : "",
        is_published: data.is_published ?? true,
      });
      setFetching(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.honoree_name.trim() || !form.achievement.trim()) { toast.error("Honoree name and achievement are required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/scholarships", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...form, min_age: form.min_age ? Number(form.min_age) : undefined, max_age: form.max_age ? Number(form.max_age) : undefined }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Scholarship updated");
    router.push(`/upasabha/${slug}/admin/services/scholarships`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/services/scholarships`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Scholarships</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit</span>
      </div>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Scholarship Announcement</h1>
        <form onSubmit={submit} className="space-y-5">
          <div className="card space-y-5">
            <div>
              <label className="label">Honoree Name <span className="text-red-500">*</span></label>
              <input className="input-field" value={form.honoree_name} onChange={e => setForm(f => ({ ...f, honoree_name: e.target.value }))} />
            </div>
            <div>
              <label className="label">Achievement <span className="text-red-500">*</span></label>
              <input className="input-field" value={form.achievement} onChange={e => setForm(f => ({ ...f, achievement: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Course</label>
                <input className="input-field" value={form.course} onChange={e => setForm(f => ({ ...f, course: e.target.value }))} />
              </div>
              <div>
                <label className="label">Institution</label>
                <input className="input-field" value={form.institution} onChange={e => setForm(f => ({ ...f, institution: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Congratulatory Message</label>
              <textarea className="input-field min-h-20 resize-y" value={form.upasabha_message} onChange={e => setForm(f => ({ ...f, upasabha_message: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/services/scholarships`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
