import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus, Globe, Lock } from "lucide-react";
import EventActions from "./EventActions";

interface Props { params: Promise<{ slug: string }> }

export default async function EventsPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: events } = await admin.from("events").select("*").eq("upasabha_id", adminRow?.upasabha_id).order("date", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Events</h1>
        <Link href={`/upasabha/${slug}/admin/events/new`} className="btn-primary gap-2"><Plus className="h-4 w-4" /> Add Event</Link>
      </div>
      <div className="card overflow-hidden p-0">
        {!events?.length ? (
          <p className="py-12 text-center text-sm text-gray-400">No events yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">Event</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Venue</th>
                <th className="px-4 py-3 text-left">Visibility</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{ev.title}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(ev.date)}</td>
                  <td className="px-4 py-3 text-gray-500">{ev.venue ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-gray-500">
                      {ev.visibility === "public" ? <Globe className="h-3.5 w-3.5 text-green-500" /> : ev.visibility === "members_statewide" ? <Globe className="h-3.5 w-3.5 text-blue-500" /> : <Lock className="h-3.5 w-3.5 text-amber-500" />}
                      {ev.visibility === "public" ? "Public" : ev.visibility === "members_statewide" ? "All members" : "Our members"}
                    </span>
                  </td>
                  <td className="px-4 py-3"><span className={`badge ${ev.is_published ? "badge-active" : "badge-pending"}`}>{ev.is_published ? "Published" : "Draft"}</span></td>
                  <td className="px-4 py-3 text-right"><EventActions eventId={ev.id} isPublished={ev.is_published} slug={slug} requiresRsvp={ev.requires_rsvp ?? false} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
