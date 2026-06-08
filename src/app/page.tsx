import Link from "next/link";
import {
  ArrowRight,
  Newspaper,
  CalendarDays,
  Briefcase,
  HeartHandshake,
  Flame,
  GraduationCap,
  Users,
  Building2,
  MapPin,
} from "lucide-react";
import StateNavbar from "@/components/layout/StateNavbar";
import StateFooter from "@/components/layout/StateFooter";
import { createServerClient } from "@/lib/supabase";
import { DISTRICTS } from "@/types";

// Force dynamic so auth cookies are always read fresh.
export const dynamic = "force-dynamic";

interface HomeStats {
  upasabhas: number;
  members: number;
}

async function getStats(): Promise<HomeStats> {
  // Each stat is isolated so one failure never blocks the other.
  let upasabhas = 0;
  let members = 0;

  try {
    // Anon key can count approved upasabhas — this is public data per RLS.
    const supabase = await createServerClient();
    const { count } = await supabase
      .from("upasabhas")
      .select("id", { count: "exact", head: true })
      .in("status", ["approved", "active"]);
    upasabhas = count ?? 0;
  } catch {
    // DB not yet configured or unreachable — show 0.
  }

  try {
    // Member count uses the anon key with an open policy.
    // If RLS blocks it we gracefully show 0.
    const supabase = await createServerClient();
    const { count } = await supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved");
    members = count ?? 0;
  } catch {
    // RLS blocks anonymous count — leave as 0.
  }

  return { upasabhas, members };
}

const OFFERINGS = [
  {
    icon: Newspaper,
    title: "News & Announcements",
    desc: "Community updates aggregated from every upasabha across the state.",
  },
  {
    icon: CalendarDays,
    title: "Events",
    desc: "Festivals, meetings and gatherings — with RSVPs where needed.",
  },
  {
    icon: Briefcase,
    title: "Job Board",
    desc: "Opportunities shared within the community, matched to your skills.",
  },
  {
    icon: HeartHandshake,
    title: "Marriage Portal",
    desc: "A trusted space for families to connect for matrimony.",
  },
  {
    icon: Flame,
    title: "Poojari Directory",
    desc: "Find priests for temple and home ceremonies near you.",
  },
  {
    icon: GraduationCap,
    title: "Scholarships",
    desc: "Recognise achievements and support students in the community.",
  },
] as const;

export default async function HomePage() {
  // getStats never throws — failures return zeros.
  const stats = await getStats();

  const statItems = [
    { icon: MapPin, label: "Districts", value: DISTRICTS.length },
    { icon: Building2, label: "Upasabhas", value: stats.upasabhas },
    { icon: Users, label: "Members", value: stats.members },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <StateNavbar />
      <main className="flex-1">

        {/* ── Hero ── */}
        <section className="bg-gradient-to-b from-sabha-100/70 via-sabha-50/50 to-white">
          <div className="section flex flex-col items-center py-20 text-center sm:py-28">
            <span className="badge-info mb-5">Statewide community platform</span>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight text-gray-900 sm:text-5xl">
              Uniting Namboodiri families across{" "}
              <span className="text-sabha-700">Kerala</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-gray-600">
              The Yogakshema Sabha brings together local upasabhas from all 14
              districts — sharing news, events, opportunities and services in one
              place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register-upasabha" className="btn-primary px-6 py-3">
                Register your Upasabha
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/upasabhas" className="btn-secondary px-6 py-3">
                Explore the directory
              </Link>
            </div>
          </div>
        </section>

        {/* ── Stats bar ── */}
        <section className="section -mt-10">
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-sabha-100 bg-white p-6 shadow-sm sm:grid-cols-3">
            {statItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-center gap-4 py-4"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                  <item.icon className="h-6 w-6" />
                </span>
                <div className="text-left">
                  <p className="text-3xl font-bold text-gray-900">
                    {item.value}
                  </p>
                  <p className="text-sm text-gray-500">{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── What we offer ── */}
        <section className="section py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-gray-900">What we offer</h2>
            <p className="mt-3 text-gray-600">
              Everything an upasabha and its families need, built into one
              platform.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {OFFERINGS.map((item) => (
              <div key={item.title} className="card-hover">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                  <item.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── District directory teaser ── */}
        <section className="bg-sabha-50/60 py-16 sm:py-20">
          <div className="section">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">
                  Upasabhas in every district
                </h2>
                <p className="mt-3 max-w-xl text-gray-600">
                  From Kasaragod to Thiruvananthapuram, find the upasabha closest
                  to your family.
                </p>
              </div>
              <Link href="/upasabhas" className="btn-secondary shrink-0">
                View full directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
              {DISTRICTS.map((district) => (
                <Link
                  key={district}
                  href="/upasabhas"
                  className="rounded-xl border border-sabha-100 bg-white px-3 py-3 text-center text-sm font-medium text-gray-700 transition hover:border-sabha-300 hover:text-sabha-700"
                >
                  {district}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="section py-16 sm:py-20">
          <div className="rounded-3xl bg-sabha-700 px-6 py-14 text-center text-white sm:px-12">
            <h2 className="text-3xl font-bold text-white">
              Bring your upasabha online
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sabha-100">
              Register your local upasabha to manage members, share news and
              events, and connect with the wider community.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register-upasabha"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-sabha-800 shadow-sm transition hover:bg-sabha-50"
              >
                Register Upasabha
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Member Login
              </Link>
            </div>
          </div>
        </section>

      </main>
      <StateFooter />
    </div>
  );
}
