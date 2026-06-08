import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, MapPin, User, Phone, Mail, Building2,
  CalendarDays, IndianRupee, Globe, ShieldCheck,
} from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase-admin";
import ApproveRejectButtons from "@/components/admin/ApproveRejectButtons";
import { formatDate, formatCurrency } from "@/lib/utils";
import type { Upasabha, UpasabhaStatus } from "@/types";

export const dynamic = "force-dynamic";

function statusBadgeClass(status: UpasabhaStatus): string {
  switch (status) {
    case "pending":   return "badge-pending";
    case "approved":  return "badge-approved";
    case "active":    return "badge-active";
    case "rejected":  return "badge badge-error";
    case "suspended": return "badge-suspended";
    default:          return "badge-info";
  }
}

async function getUpasabha(id: string): Promise<Upasabha | null> {
  try {
    const admin = supabaseAdmin();
    const { data } = await admin.from("upasabhas").select("*").eq("id", id).maybeSingle();
    return (data as Upasabha | null) ?? null;
  } catch {
    return null;
  }
}

export default async function AdminUpasabhaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const upasabha = await getUpasabha(id);
  if (!upasabha) notFound();

  const rows = [
    { icon: MapPin,       label: "District",      value: upasabha.district },
    { icon: User,         label: "President",      value: upasabha.president_name || "—" },
    { icon: Phone,        label: "Phone",          value: upasabha.phone || "—" },
    { icon: Mail,         label: "Contact email",  value: upasabha.email || "—" },
    { icon: Building2,    label: "Office address", value: upasabha.office_address || "—" },
    { icon: Globe,        label: "URL slug",       value: `/upasabha/${upasabha.slug}` },
    {
      icon: ShieldCheck,
      label: "Admin portal login email",
      value: upasabha.admin_email || "—",
      note: "Used by the upasabha secretary to log into the admin panel. Not shown publicly.",
    },
    {
      icon: IndianRupee,
      label: "Membership fee",
      value: upasabha.fee_amount > 0 ? formatCurrency(upasabha.fee_amount) : "Free (payments inactive)",
    },
    { icon: CalendarDays, label: "Registered", value: formatDate(upasabha.created_at) },
    {
      icon: CalendarDays,
      label: "Approved",
      value: upasabha.approved_at ? formatDate(upasabha.approved_at) : "—",
    },
  ];

  const isPending   = upasabha.status === "pending";
  const isRejected  = upasabha.status === "rejected";
  const isSuspended = upasabha.status === "suspended";
  const isLive      = upasabha.status === "approved" || upasabha.status === "active";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/admin/upasabhas"
        className="inline-flex items-center gap-1 text-sm font-medium text-sabha-700 hover:text-sabha-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to upasabhas
      </Link>

      <header className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-3xl font-bold text-gray-900">{upasabha.name}</h1>
            <span className={statusBadgeClass(upasabha.status)}>{upasabha.status}</span>
          </div>
          {upasabha.name_ml && <p className="mt-1 text-gray-600">{upasabha.name_ml}</p>}
        </div>
      </header>

      <div className="mt-6 card divide-y divide-gray-100 p-0">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start gap-4 px-6 py-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sabha-100 text-sabha-700">
              <row.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{row.label}</p>
              <p className="text-sm font-medium text-gray-900 break-all">{row.value}</p>
              {"note" in row && row.note && (
                <p className="mt-0.5 text-xs text-gray-400 italic">{row.note}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 card">
        <h2 className="text-lg font-semibold text-gray-900">Actions</h2>

        {isPending && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              Review the registration details above, then approve to publish this upasabha&apos;s
              public page and create their admin login, or reject to deny the registration.
            </p>
            <div className="mt-4">
              <ApproveRejectButtons
                upasabhaId={upasabha.id}
                upasabhaName={upasabha.name}
                presidentPhone={upasabha.phone ?? undefined}
                size="md"
              />
            </div>
          </>
        )}

        {isRejected && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              This registration was rejected. All data is preserved. You can reinstate it at any
              time — this will re-approve the upasabha and restore their portal access.
            </p>
            <div className="mt-4">
              <ApproveRejectButtons
                upasabhaId={upasabha.id}
                upasabhaName={upasabha.name}
                isReinstate
                showReject={false}
                size="md"
              />
            </div>
          </>
        )}

        {isSuspended && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              This upasabha is suspended. Reinstating it will restore their public page and admin
              panel access.
            </p>
            <div className="mt-4">
              <ApproveRejectButtons
                upasabhaId={upasabha.id}
                upasabhaName={upasabha.name}
                isReinstate
                showReject={false}
                size="md"
              />
            </div>
          </>
        )}

        {isLive && (
          <>
            <p className="mt-1 text-sm text-gray-600">
              This upasabha is live. You can suspend it if needed — this will hide their public page
              and block admin panel access until reinstated.
            </p>
            <div className="mt-4">
              <ApproveRejectButtons
                upasabhaId={upasabha.id}
                upasabhaName={upasabha.name}
                presidentPhone={upasabha.phone ?? undefined}
                showReject
                size="md"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
