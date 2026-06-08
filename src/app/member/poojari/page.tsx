import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { Phone, BookUser } from "lucide-react";

export default async function PoojariPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const admin = supabaseAdmin();
  const { data: family } = await admin.from("families").select("upasabha_id").eq("user_id", user.id).eq("status", "approved").maybeSingle();

  // Members can see all active listings; public ones are also visible to non-members
  const { data: listings } = await admin.from("poojari_listings")
    .select("*, upasabha:upasabhas(name, district)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  const serviceLabel: Record<string, string> = { temple: "Temple", home: "Home", both: "Temple & Home" };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Poojari Directory</h1>
        <p className="mt-1 text-sm text-gray-500">Active poojari listings from all upasabhas</p>
      </div>
      {!listings?.length ? (
        <div className="card text-center py-12 text-sm text-gray-400">No poojari listings available</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((p) => (
            <div key={p.id} className="card space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sabha-100 text-sabha-600">
                  <BookUser className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-gray-900">{p.name}</p>
                  {p.specialisation && <p className="text-sm text-gray-600">{p.specialisation}</p>}
                </div>
              </div>
              <div className="space-y-1 text-xs text-gray-500">
                {p.service_type && <p>Service: {serviceLabel[p.service_type] ?? p.service_type}</p>}
                {p.availability && <p>Available: {p.availability}</p>}
                <p>Upasabha: {(p.upasabha as {name?: string} | null)?.name ?? "—"}</p>
              </div>
              {p.phone && (
                <a href={`tel:${p.phone}`} className="flex items-center gap-2 rounded-lg border border-sabha-200 bg-sabha-50 px-3 py-2 text-sm font-medium text-sabha-700 hover:bg-sabha-100">
                  <Phone className="h-4 w-4" /> {p.phone}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
