"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Bell, Briefcase, Heart, MessageCircle } from "lucide-react";

interface Props {
  familyId: string;
  memberId: string | null;
  familyPrefs: {
    marriage_portal_opted_in: boolean;
    job_board_opted_in: boolean;
  };
  memberPrefs: {
    whatsapp_opted_in: boolean;
    job_notification_opted_in: boolean;
    job_search_active: boolean;
    daily_digest_opted_in: boolean;
  };
}

interface ToggleRowProps {
  icon: React.ElementType;
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

function ToggleRow({ icon: Icon, label, description, checked, onChange, disabled }: ToggleRowProps) {
  return (
    <label className={`flex items-start gap-3 cursor-pointer rounded-xl border p-4 transition ${
      disabled ? "opacity-50 cursor-not-allowed" : "hover:border-sabha-300 hover:bg-sabha-50"
    } ${checked ? "border-sabha-400 bg-sabha-50" : "border-gray-200"}`}>
      <input
        type="checkbox"
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-sabha-600"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
      />
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${checked ? "bg-sabha-100 text-sabha-700" : "bg-gray-100 text-gray-500"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        <p className="mt-0.5 text-xs text-gray-500 leading-relaxed">{description}</p>
      </div>
    </label>
  );
}

export default function PreferencesForm({ familyId, memberId, familyPrefs, memberPrefs }: Props) {
  const [fp, setFp] = useState(familyPrefs);
  const [mp, setMp] = useState(memberPrefs);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const [famRes, memRes] = await Promise.all([
        fetch("/api/member/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "family", family_id: familyId, prefs: fp }),
        }),
        memberId
          ? fetch("/api/member/preferences", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: "member", member_id: memberId, prefs: mp }),
            })
          : Promise.resolve({ ok: true }),
      ]);

      if (!famRes.ok || !(memRes as { ok: boolean }).ok) {
        toast.error("Failed to save preferences. Please try again.");
        return;
      }
      toast.success("Preferences saved!");
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card space-y-5">
      <div>
        <h2 className="text-base font-bold text-gray-900">My Preferences</h2>
        <p className="mt-0.5 text-xs text-gray-500">Control which features and notifications you receive.</p>
      </div>

      {/* Family-level prefs */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Features</p>
        <ToggleRow
          icon={Heart}
          label="Marriage Portal"
          description="Allow your family to appear in marriage listings and browse proposals from members statewide."
          checked={fp.marriage_portal_opted_in}
          onChange={v => setFp(p => ({ ...p, marriage_portal_opted_in: v }))}
        />
        <ToggleRow
          icon={Briefcase}
          label="Job Board"
          description="See job listings from upasabhas matched to your qualification. Turn this off to hide the job board completely."
          checked={fp.job_board_opted_in}
          onChange={v => setFp(p => ({ ...p, job_board_opted_in: v }))}
        />
      </div>

      {/* WhatsApp / notification prefs */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-400">WhatsApp Notifications</p>
        <ToggleRow
          icon={MessageCircle}
          label="WhatsApp Notifications (Master)"
          description="Receive any WhatsApp messages from Yogakshema Sabha. Turning this off disables ALL WhatsApp alerts below."
          checked={mp.whatsapp_opted_in}
          onChange={v => setMp(p => ({ ...p, whatsapp_opted_in: v }))}
        />
        <ToggleRow
          icon={Briefcase}
          label="Job Alerts"
          description="Get a WhatsApp message when a new job matching your qualification is posted."
          checked={mp.job_notification_opted_in}
          onChange={v => setMp(p => ({ ...p, job_notification_opted_in: v }))}
          disabled={!mp.whatsapp_opted_in}
        />
        <ToggleRow
          icon={Bell}
          label="Daily Digest (8 AM)"
          description="Receive a daily WhatsApp summary of new news, events, jobs, and announcements. Sent once each morning."
          checked={mp.daily_digest_opted_in}
          onChange={v => setMp(p => ({ ...p, daily_digest_opted_in: v }))}
          disabled={!mp.whatsapp_opted_in}
        />
      </div>

      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="btn-primary w-full py-3"
      >
        {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Preferences"}
      </button>
    </div>
  );
}
