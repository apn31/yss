"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft, Globe, Lock } from "lucide-react";

type VisibilityOption = "upasabha_only" | "public";

const VISIBILITY_OPTIONS: { value: VisibilityOption; label: string; description: string; icon: React.ElementType }[] = [
  {
    value: "upasabha_only",
    label: "Our members only",
    description: "Visible to approved members of your upasabha. Not shown on the public website.",
    icon: Lock,
  },
  {
    value: "public",
    label: "Public (visible on website)",
    description: "Anyone can read this — shown on the public news page and the state website.",
    icon: Globe,
  },
];

export default function NewNewsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    body: "",
    visibility: "upasabha_only" as VisibilityOption,
    is_published: false,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) { toast.error("Title and body are required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success(form.is_published ? "News published!" : "Draft saved");
    router.push(`/upasabha/${slug}/admin/news`);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/news`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> News
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">New Post</span>
      </div>

      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Post News</h1>

        <form onSubmit={submit} className="card space-y-6">
          <div>
            <label className="label">Title <span className="text-red-500">*</span></label>
            <input
              className="input-field"
              placeholder="News headline"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">Body <span className="text-red-500">*</span></label>
            <textarea
              className="input-field min-h-48 resize-y"
              placeholder="Write the full news content here…"
              value={form.body}
              onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
            />
          </div>

          {/* Visibility selector */}
          <div>
            <label className="label">Who can see this?</label>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {VISIBILITY_OPTIONS.map(({ value, label, description, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                    form.visibility === value
                      ? "border-sabha-500 bg-sabha-50 ring-1 ring-sabha-400"
                      : "border-gray-200 hover:border-sabha-300 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value={value}
                    checked={form.visibility === value}
                    onChange={() => setForm(f => ({ ...f, visibility: value }))}
                    className="sr-only"
                  />
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    form.visibility === value ? "bg-sabha-100 text-sabha-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{label}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{description}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-400">
              Note: &quot;All members statewide&quot; notices are sent by the state administration only.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-sabha-600"
              checked={form.is_published}
              onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))}
            />
            Publish immediately
          </label>

          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/news`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : form.is_published ? "Publish" : "Save Draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
