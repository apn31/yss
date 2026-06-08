import { redirect, notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate, formatTime } from "@/lib/utils";
import { CalendarDays, MapPin, Clock, ArrowLeft, Building2 } from "lucide-react";
import Link from "next/link";
import RsvpButton from "./RsvpButton";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  const { data: family } = await admin
    .from("families")
    .select("id, upasabha_id")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();
  if (!family) redirect("/member/dashboard");

  const { data: event } = await admin
    .from("events")
    .select("*, upasabha:upasabhas(name, district)")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (!event) notFound();

  const upa = event.upasabha as { name: string; district: string } | null;

  let existingRsvp: { id: string; status: string; attendee_count: number } | null = null;
  if (event.requires_rsvp) {
    const { data: rsvp } = await admin
      .from("event_rsvps")
      .select("id, status, attendee_count")
      .eq("event_id", id)
      .eq("family_id", family.id)
      .eq("is_archived", false)
      .maybeSingle();
    existingRsvp = rsvp ?? null;
  }

  const isPast = new Date(event.date) < new Date(new Date().toDateString());

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <Link href="/member/events" className="flex items-center gap-1 text-sm text-sabha-700 hover:text-sabha-800">
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </Link>

      <div className="card space-y-4">
        {event.image_url && (
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full rounded-xl object-cover max-h-64"
          />
        )}

        <div>
          <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
          {upa && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
              <Building2 className="h-3 w-3" /> {upa.name}, {upa.district}
            </p>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-2 text-sm text-gray-600 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-sabha-500 shrink-0" />
            <span>{formatDate(event.date)}</span>
          </div>
          {event.time && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-sabha-500 shrink-0" />
              <span>{formatTime(event.time)}</span>
            </div>
          )}
          {event.venue && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <MapPin className="h-4 w-4 text-sabha-500 shrink-0" />
              <span>{event.venue}</span>
            </div>
          )}
        </dl>

        {event.description && (
          <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap border-t border-gray-100 pt-4">
            {event.description}
          </p>
        )}

        {event.max_attendees && (
          <p className="text-xs text-gray-400">Max attendees: {event.max_attendees}</p>
        )}
      </div>

      {event.requires_rsvp && !isPast && (
        <RsvpButton
          eventId={id}
          familyId={family.id}
          existingRsvp={existingRsvp}
        />
      )}

      {isPast && (
        <div className="rounded-lg bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">
          This event has passed.
        </div>
      )}
    </div>
  );
}
