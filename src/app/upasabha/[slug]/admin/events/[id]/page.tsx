import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import { notFound } from "next/navigation";
import RsvpAdminActions from "./RsvpAdminActions";

interface Props { params: Promise<{ slug: string; id: string }> }

export default async function EventDetailAdminPage({ params }: Props) {
  const { slug, id } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();

  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: event } = await admin.from("events").select("*").eq("id", id).eq("upasabha_id", adminRow?.upasabha_id).maybeSingle();
  if (!event) notFound();

  const { data: rsvps } = await admin.from("event_rsvps")
    .select("*, family:families(id, illam_name, head_name)")
    .eq("event_id", id)
    .order("created_at", { ascending: false });

  const totalAttendees = (rsvps ?? []).reduce((sum, r) => sum + ((r as Record<string, unknown>).attendee_count as number ?? 1), 0);

  return (
    <div className="mx-auto max-w-3xl p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/events`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Events
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700 line-clamp-1">{event.title}</span>
      </div>

      {/* Event summary */}
      <div className="card space-y-3">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-gray-900">{event.title}</h1>
          <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${event.is_published ? "badge-active" : "badge-pending"}`}>
            {event.is_published ? "Published" : "Draft"}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
          <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-gray-400" /> {event.date}{event.time ? ` at ${event.time}` : ""}</span>
          {event.venue && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gray-400" /> {event.venue}</span>}
          {event.requires_rsvp && <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-gray-400" /> Registration required{event.max_attendees ? ` · Max ${event.max_attendees}` : ""}</span>}
        </div>
        {event.description && <p className="text-sm text-gray-600">{event.description}</p>}
        <div className="flex gap-3 pt-1">
          <Link href={`/upasabha/${slug}/admin/events/${id}/edit`} className="btn-secondary py-1.5 px-4 text-sm">Edit Event</Link>
        </div>
      </div>

      {/* Registrations */}
      {event.requires_rsvp && (
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Registrations</h2>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>{(rsvps ?? []).length} families</span>
              <span className="font-medium text-gray-700">{totalAttendees} total attendees</span>
              {event.max_attendees && <span className={totalAttendees >= event.max_attendees ? "text-red-600 font-semibold" : "text-green-600"}>{event.max_attendees - totalAttendees} spots left</span>}
            </div>
          </div>

          {!rsvps?.length ? (
            <p className="py-6 text-center text-sm text-gray-400">No registrations yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {rsvps.map((rsvp) => {
                const fam = rsvp.family as { id: string; illam_name: string; head_name: string } | null;
                const rsvpData = rsvp as Record<string, unknown>;
                return (
                  <div key={rsvp.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900">{fam?.illam_name ?? "—"} Illam</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Head: {fam?.head_name ?? "—"} · {rsvpData.attendee_count as number ?? 1} attendee{(rsvpData.attendee_count as number ?? 1) !== 1 ? "s" : ""} · Registered {formatDate(rsvp.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        rsvpData.status === "approved" ? "bg-green-100 text-green-700" :
                        rsvpData.status === "cancelled" ? "bg-red-100 text-red-700" :
                        "bg-amber-100 text-amber-700"
                      } capitalize`}>
                        {rsvpData.status as string ?? "pending"}
                      </span>
                      <RsvpAdminActions rsvpId={rsvp.id} currentStatus={rsvpData.status as string ?? "pending"} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
