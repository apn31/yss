"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, MapPin, GraduationCap, Phone } from "lucide-react";
import type { StateFeed, JobWithUpasabha } from "@/types";
import { formatDate } from "@/lib/utils";

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobWithUpasabha[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/state/feed")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json() as Promise<StateFeed>;
      })
      .then((data) => {
        if (active) setJobs(data.jobs ?? []);
      })
      .catch(() => {
        if (active) setError("We couldn't load jobs right now.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="section py-16 sm:py-20">
      <header className="mb-10">
        <span className="badge-info">Job board</span>
        <h1 className="mt-4 text-4xl font-bold text-gray-900">
          Opportunities in the community
        </h1>
        <p className="mt-3 max-w-2xl text-gray-600">
          Job openings shared by upasabhas across Kerala.
        </p>
      </header>

      {error ? (
        <EmptyState title="Something went wrong" message={error} />
      ) : jobs === null ? (
        <LoadingList />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No open positions"
          message="When upasabhas publish job listings, they'll appear here."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="card flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex gap-4">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700 sm:flex">
                  <Briefcase className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {job.title}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {job.company || "Community listing"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    {job.location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-sabha-600" />
                        {job.location}
                      </span>
                    ) : null}
                    {job.qualification_req ? (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5 text-sabha-600" />
                        {job.qualification_req}
                      </span>
                    ) : null}
                    {job.contact ? (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 text-sabha-600" />
                        {job.contact}
                      </span>
                    ) : null}
                  </div>
                  {job.description ? (
                    <p className="mt-3 line-clamp-2 max-w-2xl text-sm text-gray-600">
                      {job.description}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="shrink-0 text-left text-xs text-gray-500 sm:text-right">
                <p>Posted {formatDate(job.created_at)}</p>
                {job.expires_at ? (
                  <p className="mt-1">Closes {formatDate(job.expires_at)}</p>
                ) : null}
                {job.upasabha ? (
                  <Link
                    href={`/upasabha/${job.upasabha.slug}`}
                    className="mt-1 block font-medium text-sabha-700 hover:text-sabha-800"
                  >
                    {job.upasabha.name}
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

function LoadingList() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="h-5 w-1/3 rounded bg-gray-200" />
          <div className="mt-3 h-3 w-1/4 rounded bg-gray-100" />
          <div className="mt-3 h-3 w-2/3 rounded bg-gray-100" />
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
