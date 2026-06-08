import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import ScholarshipActions from "./ScholarshipActions";

interface Props { params: Promise<{ slug: string }> }

export default async function ScholarshipsPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: scholarships } = await admin.from("scholarships").select("*").eq("upasabha_id", adminRow?.upasabha_id).order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Scholarships</h1>
        <Link href={`/upasabha/${slug}/admin/services/scholarships/new`} className="btn-primary gap-2"><Plus className="h-4 w-4" /> Add Announcement</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!scholarships?.length ? (
          <p className="col-span-3 py-12 text-center text-sm text-gray-400">No scholarship announcements yet.</p>
        ) : scholarships.map((s) => (
          <div key={s.id} className="card relative">
            <p className="text-xs font-semibold uppercase tracking-wide text-sabha-600 mb-1">Congratulations!</p>
            <p className="font-semibold text-gray-900">{(s as unknown as { honoree_name?: string }).honoree_name ?? (s as unknown as { student_name?: string }).student_name}</p>
            <p className="mt-1 text-sm text-gray-600">{s.achievement}</p>
            {s.course && <p className="mt-0.5 text-xs text-gray-400">{s.course} {s.institution ? `· ${s.institution}` : ""}</p>}
            <p className="mt-2 text-xs text-gray-400">{formatDate(s.published_at)}</p>
            <ScholarshipActions scholarshipId={s.id} slug={slug} />
          </div>
        ))}
      </div>
    </div>
  );
}
