"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";

export default function NewJobPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: "", company: "", location: "", qualification_req: "", description: "", contact: "", expires_at: "", is_published: false });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Job title is required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success(form.is_published ? "Job posted! WhatsApp alerts sent to matched members." : "Draft saved");
    router.push(`/upasabha/${slug}/admin/jobs`);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/jobs`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Jobs</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">New Job</span>
      </div>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Post Job</h1>
        <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          When published, members whose qualification matches will receive a WhatsApp notification automatically.
        </div>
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
            <input className="input-field" placeholder="e.g. B.Tech, MBA — used for WhatsApp matching" value={form.qualification_req} onChange={e => setForm(f => ({ ...f, qualification_req: e.target.value }))} />
          </div>
          <div>
            <label className="label">Job Description</label>
            <textarea className="input-field min-h-32 resize-y" placeholder="Roles, responsibilities, salary range…" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact</label>
              <input className="input-field" placeholder="Email or phone to apply" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <div>
              <label className="label">Expires On</label>
              <input type="date" className="input-field" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} />
            Publish and send WhatsApp alerts immediately
          </label>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/jobs`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
