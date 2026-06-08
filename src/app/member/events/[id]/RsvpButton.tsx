"use client";

import { useState } from "react";
import { Loader2, CheckCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

interface Props {
  eventId: string;
  familyId: string;
  existingRsvp: { id: string; status: string; attendee_count: number } | null;
}

export default function RsvpButton({ eventId, familyId, existingRsvp }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [attendeeCount, setAttendeeCount] = useState(existingRsvp?.attendee_count ?? 1);

  async function register() {
    setLoading(true);
    const res = await fetch("/api/member/rsvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_id: eventId, family_id: familyId, attendee_count: attendeeCount }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(json.error ?? "Registration failed"); return; }
    toast.success("You are registered for this event!");
    setShowForm(false);
    router.refresh();
  }

  async function cancel() {
    if (!existingRsvp) return;
    setLoading(true);
    const res = await fetch(`/api/member/rsvp?id=${existingRsvp.id}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) { toast.error("Failed to cancel registration"); return; }
    toast.success("Registration cancelled");
    router.refresh();
  }

  if (existingRsvp) {
    return (
      <div className="card flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="h-5 w-5" />
          <div>
            <p className="font-semibold text-sm">You are registered</p>
            <p className="text-xs text-gray-500">{existingRsvp.attendee_count} attendee{existingRsvp.attendee_count !== 1 ? "s" : ""} · {existingRsvp.status}</p>
          </div>
        </div>
        <button
          onClick={cancel}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
          Cancel
        </button>
      </div>
    );
  }

  if (showForm) {
    return (
      <div className="card space-y-4">
        <h3 className="font-semibold text-gray-900">Register for Event</h3>
        <div>
          <label className="label">Number of attendees from your family</label>
          <input
            type="number"
            min={1}
            max={20}
            className="input-field w-32"
            value={attendeeCount}
            onChange={(e) => setAttendeeCount(Math.max(1, Number(e.target.value)))}
          />
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowForm(false)} className="btn-secondary flex-1 py-2.5">Cancel</button>
          <button onClick={register} disabled={loading} className="btn-primary flex-1 py-2.5">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Registering…</> : "Confirm Registration"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowForm(true)}
      className="btn-primary w-full py-3"
    >
      Register for this Event
    </button>
  );
}
