import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus } from "lucide-react";
import JobActions from "./JobActions";

interface Props { params: Promise<{ slug: string }> }

export default async function JobsPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: jobs } = await admin.from("job_listings").select("*").eq("upasabha_id", adminRow?.upasabha_id).order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Job Listings</h1>
        <Link href={`/upasabha/${slug}/admin/jobs/new`} className="btn-primary gap-2"><Plus className="h-4 w-4" /> Post Job</Link>
      </div>
      <div className="card overflow-hidden p-0">
        {!jobs?.length ? (
          <p className="py-12 text-center text-sm text-gray-400">No job listings yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Company</th>
                <th className="px-4 py-3 text-left">Qualification</th>
                <th className="px-4 py-3 text-left">Expires</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{j.title}</td>
                  <td className="px-4 py-3 text-gray-600">{j.company ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[140px] truncate">{j.qualification_req ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500">{j.expires_at ? formatDate(j.expires_at) : "No expiry"}</td>
                  <td className="px-4 py-3"><span className={`badge ${j.is_published ? "badge-active" : "badge-pending"}`}>{j.is_published ? "Live" : "Draft"}</span></td>
                  <td className="px-4 py-3 text-right"><JobActions jobId={j.id} isPublished={j.is_published} slug={slug} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
