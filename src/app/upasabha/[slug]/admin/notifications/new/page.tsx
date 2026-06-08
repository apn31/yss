"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft } from "lucide-react";

export default function NewNotificationPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "", body: "", channel: "whatsapp", target: "all_members",
    scheduled_at: "", send_immediately: false,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) { toast.error("Title and message body are required"); return; }
    setLoading(true);
    const payload = {
      ...form,
      scheduled_at: form.send_immediately || !form.scheduled_at ? null : form.scheduled_at,
    };
    const res = await fetch("/api/upasabha/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    if (form.send_immediately) {
      toast.success("Notification sent immediately!");
    } else {
      toast.success("Notification scheduled successfully!");
    }
    router.push(`/upasabha/${slug}/admin/notifications`);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/notifications`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Notifications
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">New</span>
      </div>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">New Notification</h1>
        <form onSubmit={submit} className="space-y-6">
          <div className="card space-y-5">
            <div>
              <label className="label">Title <span className="text-red-500">*</span></label>
              <input className="input-field" placeholder="Notification heading" value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="label">Message Body <span className="text-red-500">*</span></label>
              <textarea className="input-field min-h-28 resize-y" placeholder="Write the full message here…"
                value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
              <p className="mt-1 text-xs text-gray-400">{form.body.length}/1000 characters</p>
            </div>
          </div>

          <div className="card space-y-5">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Delivery Settings</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Channel</label>
                <select className="input-field" value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="in_app">In-App Only</option>
                  <option value="both">WhatsApp + In-App</option>
                </select>
              </div>
              <div>
                <label className="label">Target Audience</label>
                <select className="input-field" value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))}>
                  <option value="all_members">All Members</option>
                  <option value="approved_only">Approved Members Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-3 cursor-pointer mb-3">
                <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600"
                  checked={form.send_immediately} onChange={e => setForm(f => ({ ...f, send_immediately: e.target.checked }))} />
                <span className="text-sm font-medium text-gray-700">Send immediately</span>
              </label>

              {!form.send_immediately && (
                <div>
                  <label className="label">Schedule Date &amp; Time</label>
                  <input type="datetime-local" className="input-field"
                    min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                    value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                  <p className="mt-1 text-xs text-gray-400">
                    The notification will be sent at the scheduled time by the background cron job.
                    Minimum 1 minute in the future.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Link href={`/upasabha/${slug}/admin/notifications`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> {form.send_immediately ? "Sending…" : "Scheduling…"}</> : form.send_immediately ? "Send Now" : "Schedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
