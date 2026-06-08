"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft, Globe, Lock } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";

type VisibilityOption = "upasabha_only" | "public";

export default function EditEventPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form, setForm] = useState({ title: "", description: "", date: "", time: "", venue: "", visibility: "upasabha_only" as VisibilityOption, requires_rsvp: false, is_published: false });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("events").select("title,description,date,time,venue,visibility,requires_rsvp,is_published").eq("id", id).single();
      if (data) setForm({
        title: data.title ?? "", description: data.description ?? "",
        date: data.date ?? "", time: data.time ?? "",
        venue: data.venue ?? "", visibility: (data.visibility as VisibilityOption) ?? "upasabha_only",
        requires_rsvp: data.requires_rsvp ?? false, is_published: data.is_published ?? false,
      });
      setFetching(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.date) { toast.error("Title and date are required"); return; }
    setLoading(true);
    const res = await fetch("/api/upasabha/events", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...form }) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Event updated");
    router.push(`/upasabha/${slug}/admin/events`);
  }

  if (fetching) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/events`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"><ArrowLeft className="h-4 w-4" /> Events</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Edit Event</span>
      </div>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Event</h1>
        <form onSubmit={submit} className="card space-y-5">
          <div>
            <label className="label">Event Title <span className="text-red-500">*</span></label>
            <input className="input-field" placeholder="Event name" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date <span className="text-red-500">*</span></label>
              <input type="date" className="input-field" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <label className="label">Time</label>
              <input type="time" className="input-field" value={form.time ?? ""} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Venue</label>
            <input className="input-field" placeholder="Location or venue name" value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input-field min-h-32 resize-y" placeholder="Event details…" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="label">Who can see this event?</label>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {[
                { value: "upasabha_only" as const, label: "Our members only", icon: Lock, desc: "Only your upasabha members can see this." },
                { value: "public" as const, label: "Public (on website)", icon: Globe, desc: "Visible to everyone on the public events page." },
              ].map(({ value, label, icon: Icon, desc }) => (
                <label key={value} className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${form.visibility === value ? "border-sabha-500 bg-sabha-50 ring-1 ring-sabha-400" : "border-gray-200 hover:border-sabha-300"}`}>
                  <input type="radio" name="visibility" value={value} checked={form.visibility === value} onChange={() => setForm(f => ({ ...f, visibility: value }))} className="sr-only" />
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${form.visibility === value ? "text-sabha-600" : "text-gray-400"}`} />
                  <div><p className="text-sm font-semibold text-gray-800">{label}</p><p className="text-xs text-gray-500">{desc}</p></div>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.requires_rsvp} onChange={e => setForm(f => ({ ...f, requires_rsvp: e.target.checked }))} />
              Registration required
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} />
              Published
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/events`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
