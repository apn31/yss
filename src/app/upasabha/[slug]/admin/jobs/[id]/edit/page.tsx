"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

export default function EditJobPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState({ title: "", company: "", location: "", qualification_req: "", description: "", contact: "", expires_at: "", is_published: false });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("job_listings").select("title,company,location,qualification_req,description,contact,expires_at,is_published").eq("id", id).single();
      if (data) setForm({
        title: data.title ?? "", company: data.company ?? "", location: data.location ?? "",
        qualification_req: data.qualification_req ?? "", description: data.description ?? "",
        contact: data.contact ?? "", expires_at: data.expires_at ?? "", is_published: data.is_published ?? false,
      });
      setFetching(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Job title is required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/jobs", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...form }) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Job updated");
    router.push(`/upasabha/${slug}/admin/jobs`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/jobs`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Jobs</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit Job</span>
      </div>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Job</h1>
        <form onSubmit={submit} className="card space-y-5">
          <div>
            <label className="label">Job Title <span className="text-red-500">*</span></label>
            <input className="input-field" placeholder="e.g. Software Engineer" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Company</label>
              <input className="input-field" placeholder="Employer name" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input-field" placeholder="City or remote" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Qualification Required</label>
            <input className="input-field" placeholder="e.g. B.Tech, MBA" value={form.qualification_req} onChange={e => setForm(f => ({ ...f, qualification_req: e.target.value }))} />
          </div>
          <div>
            <label className="label">Job Description</label>
            <textarea className="input-field min-h-32 resize-y" placeholder="Roles, responsibilities…" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact</label>
              <input className="input-field" placeholder="Email or phone" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <div>
              <label className="label">Expires On</label>
              <input type="date" className="input-field" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} />
            Published
          </label>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/jobs`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
