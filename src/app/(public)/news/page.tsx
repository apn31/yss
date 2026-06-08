"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Newspaper, MapPin } from "lucide-react";
import type { StateFeed, NewsWithUpasabha } from "@/types";
import { formatDate } from "@/lib/utils";

export default function NewsPage() {
  const [news, setNews] = useState<NewsWithUpasabha[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/state/feed")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json() as Promise<StateFeed>;
      })
      .then((data) => {
        if (active) setNews(data.news ?? []);
      })
      .catch(() => {
        if (active) setError("We couldn't load the news right now.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="section py-16 sm:py-20">
      <header className="mb-10">
        <span className="badge-info">Community news</span>
        <h1 className="mt-4 text-4xl font-bold text-gray-900">
          News from across Kerala
        </h1>
        <p className="mt-3 max-w-2xl text-gray-600">
          Announcements and updates shared publicly by upasabhas across the
          state.
        </p>
      </header>

      {error ? (
        <EmptyState
          title="Something went wrong"
          message={error}
        />
      ) : news === null ? (
        <LoadingGrid />
      ) : news.length === 0 ? (
        <EmptyState
          title="No news yet"
          message="When upasabhas publish public announcements, they'll appear here."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((item) => (
            <article key={item.id} className="card-hover flex flex-col">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Newspaper className="h-4 w-4 text-sabha-600" />
                <span>{formatDate(item.published_at ?? item.created_at)}</span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-gray-900">
                {item.title}
              </h2>
              <p className="mt-2 line-clamp-4 flex-1 text-sm text-gray-600">
                {item.body}
              </p>
              {item.upasabha ? (
                <Link
                  href={`/upasabha/${item.upasabha.slug}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-sabha-700 hover:text-sabha-800"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {item.upasabha.name}, {item.upasabha.district}
                </Link>
              ) : null}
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
          <div className="h-3 w-24 rounded bg-gray-200" />
          <div className="mt-4 h-5 w-3/4 rounded bg-gray-200" />
          <div className="mt-3 space-y-2">
            <div className="h-3 w-full rounded bg-gray-100" />
            <div className="h-3 w-5/6 rounded bg-gray-100" />
          </div>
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
