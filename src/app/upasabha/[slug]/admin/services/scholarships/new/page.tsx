"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, ArrowLeft, Trophy } from "lucide-react";

export default function NewScholarshipPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    honoree_name: "",
    achievement: "",
    course: "",
    institution: "",
    upasabha_message: "",
    target_qualification: "",
    min_age: "",
    max_age: "",
    is_published: true,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.honoree_name.trim() || !form.achievement.trim()) {
      toast.error("Honoree name and achievement are required");
      return;
    }
    setLoading(true);
    const payload = {
      ...form,
      min_age: form.min_age ? Number(form.min_age) : undefined,
      max_age: form.max_age ? Number(form.max_age) : undefined,
    };
    const res = await fetch("/api/upasabha/scholarships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Failed to save"); return; }
    toast.success("Scholarship announcement posted! WhatsApp alerts sent to eligible members.");
    router.push(`/upasabha/${slug}/admin/services/scholarships`);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/services/scholarships`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Scholarships
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">New Announcement</span>
      </div>

      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Scholarship Announcement</h1>
            <p className="text-sm text-gray-500">Congratulate a member on their achievement</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-6">
          <div className="card space-y-5">
            <div>
              <label className="label">Honoree Name <span className="text-red-500">*</span></label>
              <input className="input-field" placeholder="Full name of the student / achiever" value={form.honoree_name}
                onChange={e => setForm(f => ({ ...f, honoree_name: e.target.value }))} />
            </div>
            <div>
              <label className="label">Achievement <span className="text-red-500">*</span></label>
              <input className="input-field" placeholder="e.g. Secured admission to IIT, Won national award"
                value={form.achievement} onChange={e => setForm(f => ({ ...f, achievement: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Course</label>
                <input className="input-field" placeholder="e.g. B.Tech CSE" value={form.course}
                  onChange={e => setForm(f => ({ ...f, course: e.target.value }))} />
              </div>
              <div>
                <label className="label">Institution</label>
                <input className="input-field" placeholder="College / University" value={form.institution}
                  onChange={e => setForm(f => ({ ...f, institution: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Upasabha Congratulatory Message</label>
              <textarea className="input-field min-h-20 resize-y"
                placeholder="We congratulate [name] on this wonderful achievement and wish them all success…"
                value={form.upasabha_message} onChange={e => setForm(f => ({ ...f, upasabha_message: e.target.value }))} />
            </div>
          </div>

          {/* WhatsApp targeting */}
          <div className="card space-y-4">
            <h2 className="text-sm font-bold text-gray-800">WhatsApp Alert Targeting</h2>
            <p className="text-xs text-gray-500">
              Optionally narrow who receives a WhatsApp alert. Leave blank to notify all opted-in members.
            </p>
            <div>
              <label className="label">Target Qualification <span className="text-gray-400 font-normal">(optional keyword)</span></label>
              <input className="input-field" placeholder="e.g. Engineering, Medicine" value={form.target_qualification}
                onChange={e => setForm(f => ({ ...f, target_qualification: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Minimum Age <span className="text-gray-400 font-normal">(optional)</span></label>
                <input className="input-field" type="number" min={5} max={60} placeholder="e.g. 18"
                  value={form.min_age} onChange={e => setForm(f => ({ ...f, min_age: e.target.value }))} />
              </div>
              <div>
                <label className="label">Maximum Age <span className="text-gray-400 font-normal">(optional)</span></label>
                <input className="input-field" type="number" min={5} max={60} placeholder="e.g. 28"
                  value={form.max_age} onChange={e => setForm(f => ({ ...f, max_age: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href={`/upasabha/${slug}/admin/services/scholarships`} className="btn-secondary flex-1 py-3 text-center">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Post Announcement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
