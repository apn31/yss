import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  MapPin,
  Phone,
  Mail,
  User,
  Newspaper,
  CalendarDays,
  Clock,
} from "lucide-react";
import Link from "next/link";
import StateNavbar from "@/components/layout/StateNavbar";
import StateFooter from "@/components/layout/StateFooter";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate, formatTime } from "@/lib/utils";
import type { Upasabha, News, EventItem } from "@/types";

export const dynamic = "force-dynamic";

interface UpasabhaPageData {
  upasabha: Upasabha;
  news: News[];
  events: EventItem[];
}

async function getData(slug: string): Promise<UpasabhaPageData | null> {
  try {
    const admin = supabaseAdmin();
    const { data: upasabha } = await admin
      .from("upasabhas")
      .select("*")
      .eq("slug", slug)
      .in("status", ["approved", "active"])
      .maybeSingle();

    if (!upasabha) return null;
    const u = upasabha as Upasabha;
    const today = new Date().toISOString().slice(0, 10);

    const [newsRes, eventsRes] = await Promise.all([
      admin
        .from("news")
        .select("*")
        .eq("upasabha_id", u.id)
        .eq("is_published", true)
        .eq("visibility", "public")
        .order("published_at", { ascending: false })
        .limit(6),
      admin
        .from("events")
        .select("*")
        .eq("upasabha_id", u.id)
        .eq("is_published", true)
        .eq("visibility", "public")
        .gte("date", today)
        .order("date", { ascending: true })
        .limit(6),
    ]);

    return {
      upasabha: u,
      news: (newsRes.data as News[] | null) ?? [],
      events: (eventsRes.data as EventItem[] | null) ?? [],
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getData(slug);
  if (!data) return { title: "Upasabha not found" };
  return {
    title: data.upasabha.name,
    description: `${data.upasabha.name} — a Yogakshema Sabha upasabha in ${data.upasabha.district}.`,
  };
}

export default async function UpasabhaPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getData(slug);
  if (!data) notFound();

  const { upasabha, news, events } = data;

  return (
    <div className="flex min-h-screen flex-col">
      <StateNavbar />
      <main className="flex-1">
        {/* Header */}
        <section className="bg-gradient-to-b from-sabha-100/70 to-white">
          <div className="section py-14">
            <span
              className={
                upasabha.status === "active" ? "badge-active" : "badge-approved"
              }
            >
              {upasabha.status}
            </span>
            <h1 className="mt-4 text-4xl font-bold text-gray-900">
              {upasabha.name}
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-gray-600">
              <MapPin className="h-4 w-4 text-sabha-600" />
              {upasabha.district}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upasabha.president_name ? (
                <InfoChip
                  icon={<User className="h-4 w-4" />}
                  label="President"
                  value={upasabha.president_name}
                />
              ) : null}
              {upasabha.phone ? (
                <InfoChip
                  icon={<Phone className="h-4 w-4" />}
                  label="Phone"
                  value={upasabha.phone}
                />
              ) : null}
              {upasabha.email ? (
                <InfoChip
                  icon={<Mail className="h-4 w-4" />}
                  label="Email"
                  value={upasabha.email}
                />
              ) : null}
              {upasabha.office_address ? (
                <InfoChip
                  icon={<MapPin className="h-4 w-4" />}
                  label="Office"
                  value={upasabha.office_address}
                />
              ) : null}
            </div>

            <div className="mt-8 flex gap-3">
              <Link href={`/upasabha/${slug}/register`} className="btn-primary">
                Register your family
              </Link>
              <Link href="/auth/login" className="btn-secondary">
                Member login
              </Link>
            </div>
          </div>
        </section>

        <div className="section grid gap-10 py-14 lg:grid-cols-2">
          {/* News */}
          <section>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <Newspaper className="h-6 w-6 text-sabha-600" />
              Local news
            </h2>
            {news.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-sabha-200 bg-sabha-50/40 px-4 py-8 text-center text-sm text-gray-500">
                No news has been published yet.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {news.map((item) => (
                  <article key={item.id} className="card">
                    <p className="text-xs text-gray-500">
                      {formatDate(item.published_at ?? item.created_at)}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-gray-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm text-gray-600">
                      {item.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Events */}
          <section>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <CalendarDays className="h-6 w-6 text-sabha-600" />
              Upcoming events
            </h2>
            {events.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-sabha-200 bg-sabha-50/40 px-4 py-8 text-center text-sm text-gray-500">
                No upcoming events scheduled.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {events.map((item) => (
                  <article key={item.id} className="card">
                    <div className="flex items-center gap-2 text-sm font-medium text-sabha-800">
                      <CalendarDays className="h-4 w-4" />
                      {formatDate(item.date)}
                      {item.time ? (
                        <span className="ml-auto inline-flex items-center gap-1 text-xs text-sabha-700">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTime(item.time)}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-gray-900">
                      {item.title}
                    </h3>
                    {item.description ? (
                      <p className="mt-2 line-clamp-3 text-sm text-gray-600">
                        {item.description}
                      </p>
                    ) : null}
                    {item.venue ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500">
                        <MapPin className="h-3.5 w-3.5 text-sabha-600" />
                        {item.venue}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <StateFooter />
    </div>
  );
}

function InfoChip({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-sabha-100 bg-white px-4 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sabha-100 text-sabha-700">
        {icon}
      </span>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}
