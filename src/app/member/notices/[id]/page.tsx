import { redirect, notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/utils";
import { Newspaper, ArrowLeft, Building2 } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function NoticeDetailPage({ params }: Props) {
  const { id } = await params;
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

  const { data: item } = await admin
    .from("news")
    .select("*, upasabha:upasabhas(name, district)")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (!item) notFound();

  const upa = item.upasabha as { name: string; district: string } | null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <Link href="/member/notices" className="flex items-center gap-1 text-sm text-sabha-700 hover:text-sabha-800">
        <ArrowLeft className="h-4 w-4" /> Back to Notices
      </Link>

      <article className="card space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sabha-100 text-sabha-600">
            <Newspaper className="h-5 w-5" />
          </span>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900">{item.title}</h1>
            <div className="mt-1 flex items-center gap-3 text-xs text-gray-400 flex-wrap">
              <span>{formatDate(item.published_at ?? item.created_at)}</span>
              {upa && (
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" /> {upa.name}, {upa.district}
                </span>
              )}
            </div>
          </div>
        </div>

        {item.image_url && (
          <img
            src={item.image_url}
            alt={item.title}
            className="w-full rounded-xl object-cover max-h-72"
          />
        )}

        <div className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap border-t border-gray-100 pt-4">
          {item.body}
        </div>
      </article>
    </div>
  );
}
