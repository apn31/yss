import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/utils";
import { Newspaper, Globe, Users, Building2 } from "lucide-react";
import Link from "next/link";
import type { News } from "@/types";

function LayerHeader({
  icon: Icon,
  title,
  subtitle,
  color,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  color: string;
}) {
  return (
    <div className={`flex items-center gap-3 mb-4`}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h2 className="text-sm font-bold text-gray-800">{title}</h2>
        <p className="text-xs text-gray-400">{subtitle}</p>
      </div>
    </div>
  );
}

function NewsCard({ item }: { item: News & { upasabha_name?: string } }) {
  return (
    <Link href={`/member/notices/${item.id}`} className="card block hover:border-sabha-200 transition-colors">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sabha-100 text-sabha-600">
          <Newspaper className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="font-semibold text-gray-900">{item.title}</h3>
            {item.upasabha_name && (
              <span className="text-xs text-gray-400 shrink-0">{item.upasabha_name}</span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-400">{formatDate(item.published_at ?? item.created_at)}</p>
          <p className="mt-3 text-sm leading-relaxed text-gray-700 line-clamp-3">{item.body}</p>
        </div>
      </div>
    </Link>
  );
}

export default async function NoticesPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();
  const { data: family } = await admin
    .from("families")
    .select("upasabha_id, upasabha:upasabhas(name)")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();

  if (!family) redirect("/member/dashboard");

  const upasabhaId = family.upasabha_id as string;

  // ── Layer 1: Own upasabha news (upasabha_only) ──────────────────────────
  const { data: upasabhaNews } = await admin
    .from("news")
    .select("*")
    .eq("upasabha_id", upasabhaId)
    .eq("visibility", "upasabha_only")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(20);

  // ── Layer 2: State-wide member news (members_statewide, any upasabha) ───
  const { data: statewideNews } = await admin
    .from("news")
    .select("*, upasabha:upasabhas(name)")
    .eq("visibility", "members_statewide")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(20);

  // ── Layer 3: Public news (public visibility) ─────────────────────────────
  const { data: publicNews } = await admin
    .from("news")
    .select("*, upasabha:upasabhas(name)")
    .eq("visibility", "public")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(20);

  const hasAny =
    (upasabhaNews?.length ?? 0) +
    (statewideNews?.length ?? 0) +
    (publicNews?.length ?? 0) > 0;

  return (
    <div className="space-y-10 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Notices &amp; News</h1>
        <p className="mt-1 text-sm text-gray-500">All news in one place — from your upasabha, statewide, and public notices.</p>
      </div>

      {!hasAny && (
        <div className="card text-center py-12 text-sm text-gray-400">
          No news has been published yet.
        </div>
      )}

      {/* ── Layer 1: Your Upasabha ──────────────────────────────────────── */}
      {(upasabhaNews?.length ?? 0) > 0 && (
        <section>
          <LayerHeader
            icon={Building2}
            title="From Your Upasabha"
            subtitle="News and notices posted by your upasabha — for your members only"
            color="bg-sabha-100 text-sabha-700"
          />
          <div className="space-y-4">
            {upasabhaNews!.map((n) => (
              <NewsCard key={n.id} item={n as News} />
            ))}
          </div>
        </section>
      )}

      {/* ── Layer 2: State-wide ─────────────────────────────────────────── */}
      {(statewideNews?.length ?? 0) > 0 && (
        <section>
          <LayerHeader
            icon={Users}
            title="State-wide Member News"
            subtitle="Important notices for all Yogakshema Sabha members across Kerala"
            color="bg-blue-100 text-blue-700"
          />
          <div className="space-y-4">
            {statewideNews!.map((n) => {
              const upasabhaName = (n.upasabha as { name?: string } | null)?.name;
              return <NewsCard key={n.id} item={{ ...n, upasabha_name: upasabhaName } as News & { upasabha_name?: string }} />;
            })}
          </div>
        </section>
      )}

      {/* ── Layer 3: Public Notices ─────────────────────────────────────── */}
      {(publicNews?.length ?? 0) > 0 && (
        <section>
          <LayerHeader
            icon={Globe}
            title="Public Notices"
            subtitle="Open announcements visible to everyone — on the website too"
            color="bg-emerald-100 text-emerald-700"
          />
          <div className="space-y-4">
            {publicNews!.map((n) => {
              const upasabhaName = (n.upasabha as { name?: string } | null)?.name;
              return <NewsCard key={n.id} item={{ ...n, upasabha_name: upasabhaName } as News & { upasabha_name?: string }} />;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
