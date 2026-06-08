import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { Plus, Phone } from "lucide-react";
import PoojariActions from "./PoojariActions";

interface Props { params: Promise<{ slug: string }> }

export default async function PoojariPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: listings } = await admin.from("poojari_listings").select("*").eq("upasabha_id", adminRow?.upasabha_id).order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Poojari Directory</h1>
        <Link href={`/upasabha/${slug}/admin/services/poojari/new`} className="btn-primary gap-2"><Plus className="h-4 w-4" /> Add Poojari</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!listings?.length ? (
          <p className="col-span-3 py-12 text-center text-sm text-gray-400">No poojari listings yet.</p>
        ) : listings.map((p) => (
          <div key={p.id} className="card relative">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">{p.name}</p>
                {p.specialisation && <p className="mt-0.5 text-sm text-gray-600">{p.specialisation}</p>}
                <p className="mt-1 text-xs text-gray-400 capitalize">{p.service_type ?? "General"} · {p.is_public ? "Public" : "Members only"}</p>
                {p.phone && (
                  <a href={`tel:${p.phone}`} className="mt-2 flex items-center gap-1 text-xs text-sabha-700 hover:underline">
                    <Phone className="h-3 w-3" /> {p.phone}
                  </a>
                )}
                {p.availability && <p className="mt-1 text-xs text-gray-500">{p.availability}</p>}
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                {p.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <PoojariActions poojariId={p.id} isActive={p.is_active} slug={slug} />
          </div>
        ))}
      </div>
    </div>
  );
}
