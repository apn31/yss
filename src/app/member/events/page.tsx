import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate, formatTime } from "@/lib/utils";
import { CalendarDays, MapPin, Clock, Globe, Building2 } from "lucide-react";
import Link from "next/link";
import type { EventItem } from "@/types";

type EventWithUpasabha = EventItem & { upasabha?: { name: string } | null };

export default async function MemberEventsPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();
  const { data: family } = await admin
    .from("families")
    .select("upasabha_id")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();
  if (!family) redirect("/member/dashboard");

  const today = new Date().toISOString().split("T")[0];

  // Own upasabha upcoming events (upasabha_only visibility)
  const { data: myEventsRaw } = await admin
    .from("events")
    .select("*")
    .eq("upasabha_id", family.upasabha_id)
    .eq("visibility", "upasabha_only")
    .eq("is_published", true)
    .gte("date", today)
    .order("date", { ascending: true });

  // Statewide upcoming events (members_statewide or public)
  const { data: statewideEventsRaw } = await admin
    .from("events")
    .select("*, upasabha:upasabhas(name)")
    .in("visibility", ["members_statewide", "public"])
    .eq("is_published", true)
    .gte("date", today)
    .order("date", { ascending: true });

  // Past events from own upasabha
  const { data: pastEventsRaw } = await admin
    .from("events")
    .select("*")
    .eq("upasabha_id", family.upasabha_id)
    .eq("is_published", true)
    .lt("date", today)
    .order("date", { ascending: false })
    .limit(10);

  const myEvents       = (myEventsRaw       ?? []) as EventItem[];
  const statewideEvents = (statewideEventsRaw ?? []) as EventWithUpasabha[];
  const pastEvents     = (pastEventsRaw      ?? []) as EventItem[];

  const hasUpcoming = myEvents.length + statewideEvents.length > 0;

  return (
    <div className="space-y-8 p-6">
      <h1 className="text-2xl font-bold text-gray-900">Events</h1>

      {!hasUpcoming && (
        <div className="card text-center py-10 text-sm text-gray-400">No upcoming events</div>
      )}

      {/* Your upasabha events */}
      {myEvents.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-4 w-4 text-sabha-500" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Your Upasabha Events</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {myEvents.map((ev) => (
              <Link key={ev.id} href={`/member/events/${ev.id}`} className="card block space-y-3 hover:border-sabha-200 transition-colors">
                <h3 className="font-semibold text-gray-900">{ev.title}</h3>
                <div className="space-y-1 text-sm text-gray-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-sabha-500" /> {formatDate(ev.date)}
                  </p>
                  {ev.time && (
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-sabha-500" /> {formatTime(ev.time)}
                    </p>
                  )}
                  {ev.venue && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-sabha-500" /> {ev.venue}
                    </p>
                  )}
                </div>
                {ev.description && (
                  <p className="text-sm text-gray-600 line-clamp-2">{ev.description}</p>
                )}
                {ev.requires_rsvp && (
                  <span className="inline-block rounded-full bg-sabha-100 px-2.5 py-0.5 text-xs font-medium text-sabha-700">
                    Registration Required
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Statewide events */}
      {statewideEvents.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Globe className="h-4 w-4 text-blue-500" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">State-wide Events</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {statewideEvents.map((ev) => (
              <Link key={ev.id} href={`/member/events/${ev.id}`} className="card block space-y-3 hover:border-sabha-200 transition-colors">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <h3 className="font-semibold text-gray-900">{ev.title}</h3>
                  {ev.upasabha?.name && (
                    <span className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full shrink-0">
                      <Globe className="h-3 w-3" /> {ev.upasabha.name}
                    </span>
                  )}
                </div>
                <div className="space-y-1 text-sm text-gray-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-sabha-500" /> {formatDate(ev.date)}
                  </p>
                  {ev.time && (
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-sabha-500" /> {formatTime(ev.time)}
                    </p>
                  )}
                  {ev.venue && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-sabha-500" /> {ev.venue}
                    </p>
                  )}
                </div>
                {ev.description && (
                  <p className="text-sm text-gray-600 line-clamp-2">{ev.description}</p>
                )}
                {ev.requires_rsvp && (
                  <span className="inline-block rounded-full bg-sabha-100 px-2.5 py-0.5 text-xs font-medium text-sabha-700">
                    Registration Required
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Past events */}
      {pastEvents.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-500">Past Events</h2>
          <div className="card overflow-hidden p-0">
            <ul className="divide-y divide-gray-100">
              {pastEvents.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-gray-700">{ev.title}</p>
                    {ev.venue && <p className="text-xs text-gray-400">{ev.venue}</p>}
                  </div>
                  <span className="text-xs text-gray-400">{formatDate(ev.date)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
