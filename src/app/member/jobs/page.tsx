import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/utils";
import { Briefcase, MapPin, Phone, GraduationCap, BellOff } from "lucide-react";
import Link from "next/link";

export default async function MemberJobsPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();

  // Load family with opt-in flag
  const { data: family } = await admin
    .from("families")
    .select("id, upasabha_id, job_board_opted_in")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();

  if (!family) redirect("/member/dashboard");

  // If not opted in, show opt-in prompt
  if (!family.job_board_opted_in) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md text-center space-y-5">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 mx-auto">
            <BellOff className="h-8 w-8 text-gray-400" />
          </span>
          <h1 className="text-xl font-bold text-gray-900">Job Board</h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            You have not opted in to the job board. Enable it in your profile preferences to
            see job listings matched to your qualifications.
          </p>
          <Link href="/member/profile" className="btn-primary inline-flex px-6 py-2.5">
            Go to Preferences
          </Link>
        </div>
      </div>
    );
  }

  // Get head member's qualification for matching
  const { data: headMember } = await admin
    .from("members")
    .select("qualification, name")
    .eq("family_id", family.id)
    .eq("is_head", true)
    .maybeSingle();

  const qualification = headMember?.qualification ?? null;
  const today = new Date().toISOString().split("T")[0];

  // Fetch jobs: if qualification exists, filter for matching or unspecified jobs
  let jobsQuery = admin
    .from("job_listings")
    .select("*, upasabha:upasabhas(name, district)")
    .eq("is_published", true)
    .or(`expires_at.is.null,expires_at.gte.${today}`)
    .order("created_at", { ascending: false });

  if (qualification) {
    // Show jobs where no qualification is required OR qualification matches
    jobsQuery = jobsQuery.or(
      `qualification_req.is.null,qualification_req.ilike.%${qualification}%`
    );
  }

  const { data: jobs } = await jobsQuery;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Job Board</h1>
        <p className="mt-1 text-sm text-gray-500">
          {qualification
            ? `Showing jobs matched to your qualification: ${qualification}`
            : "Showing all active job listings — add your qualification in your profile to see matched jobs only."}
        </p>
      </div>

      {!jobs?.length ? (
        <div className="card text-center py-12 text-sm text-gray-400">
          No matching job listings right now. Check back soon.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {jobs.map((job) => (
            <div key={job.id} className="card space-y-3">
              <div>
                <h3 className="font-semibold text-gray-900">{job.title}</h3>
                {job.company && <p className="text-sm text-gray-600">{job.company}</p>}
              </div>
              <div className="space-y-1 text-xs text-gray-500">
                {job.location && (
                  <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {job.location}</p>
                )}
                {job.qualification_req && (
                  <p className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> {job.qualification_req}</p>
                )}
                {job.contact && (
                  <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {job.contact}</p>
                )}
                {job.expires_at && (
                  <p className="text-amber-600">Expires: {formatDate(job.expires_at)}</p>
                )}
              </div>
              {job.description && (
                <p className="text-sm text-gray-600 line-clamp-3">{job.description}</p>
              )}
              <p className="text-[11px] text-gray-400">
                Posted by: {(job.upasabha as { name?: string } | null)?.name ?? "—"}
              </p>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400 text-center">
        Manage your job board and notification preferences in{" "}
        <Link href="/member/profile" className="text-sabha-600 hover:underline">Profile → Preferences</Link>.
      </p>
    </div>
  );
}
