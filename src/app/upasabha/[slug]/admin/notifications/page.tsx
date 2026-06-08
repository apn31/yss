import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus, Clock, CheckCircle2, XCircle, Send } from "lucide-react";

interface Props { params: Promise<{ slug: string }> }

const statusIcon: Record<string, React.ReactNode> = {
  scheduled: <Clock className="h-3.5 w-3.5 text-amber-500" />,
  sent:      <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
  failed:    <XCircle className="h-3.5 w-3.5 text-red-500" />,
  draft:     <Send className="h-3.5 w-3.5 text-gray-400" />,
};

export default async function NotificationsPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: notifications } = await admin.from("notifications")
    .select("*").eq("upasabha_id", adminRow?.upasabha_id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="mt-1 text-sm text-gray-500">Schedule WhatsApp or in-app messages to your members.</p>
        </div>
        <Link href={`/upasabha/${slug}/admin/notifications/new`} className="btn-primary gap-2">
          <Plus className="h-4 w-4" /> New Notification
        </Link>
      </div>
      <div className="card overflow-hidden p-0">
        {!notifications?.length ? (
          <p className="py-12 text-center text-sm text-gray-400">No notifications yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Channel</th>
                <th className="px-4 py-3 text-left">Target</th>
                <th className="px-4 py-3 text-left">Scheduled</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {notifications.map((n) => (
                <tr key={n.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{n.title}</td>
                  <td className="px-4 py-3 capitalize text-gray-600">{n.channel ?? "—"}</td>
                  <td className="px-4 py-3 capitalize text-gray-500">{(n.target as string)?.replace("_", " ") ?? "All"}</td>
                  <td className="px-4 py-3 text-gray-400">{n.scheduled_at ? formatDate(n.scheduled_at) : "Immediate"}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 capitalize text-xs font-medium text-gray-700">
                      {statusIcon[n.status as string] ?? null} {n.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
