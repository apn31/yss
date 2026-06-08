"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Clock } from "lucide-react";
import type { StateFeed, EventWithUpasabha } from "@/types";
import { formatDate, formatTime } from "@/lib/utils";

export default function EventsPage() {
  const [events, setEvents] = useState<EventWithUpasabha[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/state/feed")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json() as Promise<StateFeed>;
      })
      .then((data) => {
        if (active) setEvents(data.events ?? []);
      })
      .catch(() => {
        if (active) setError("We couldn't load events right now.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="section py-16 sm:py-20">
      <header className="mb-10">
        <span className="badge-info">Upcoming events</span>
        <h1 className="mt-4 text-4xl font-bold text-gray-900">
          Events across the community
        </h1>
        <p className="mt-3 max-w-2xl text-gray-600">
          Festivals, meetings and gatherings hosted by upasabhas across Kerala.
        </p>
      </header>

      {error ? (
        <EmptyState title="Something went wrong" message={error} />
      ) : events === null ? (
        <LoadingGrid />
      ) : events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          message="When upasabhas publish public events, they'll appear here."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((item) => (
            <article key={item.id} className="card-hover flex flex-col">
              <div className="flex items-center gap-2 rounded-lg bg-sabha-50 px-3 py-2 text-sm font-medium text-sabha-800">
                <CalendarDays className="h-4 w-4" />
                {formatDate(item.date)}
                {item.time ? (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-sabha-700">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(item.time)}
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 text-lg font-semibold text-gray-900">
                {item.title}
              </h2>
              {item.description ? (
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-gray-600">
                  {item.description}
                </p>
              ) : (
                <div className="flex-1" />
              )}
              <div className="mt-4 space-y-1 text-xs text-gray-500">
                {item.venue ? (
                  <p className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-sabha-600" />
                    {item.venue}
                  </p>
                ) : null}
                {item.upasabha ? (
                  <Link
                    href={`/upasabha/${item.upasabha.slug}`}
                    className="block font-medium text-sabha-700 hover:text-sabha-800"
                  >
                    {item.upasabha.name}, {item.upasabha.district}
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="h-9 w-full rounded-lg bg-gray-100" />
          <div className="mt-4 h-5 w-3/4 rounded bg-gray-200" />
          <div className="mt-3 h-3 w-full rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-sabha-200 bg-sabha-50/40 p-12 text-center">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">{message}</p>
    </div>
  );
}
