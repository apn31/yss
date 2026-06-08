import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, ArrowRight, Building2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { DISTRICTS, type District, type Upasabha } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Upasabha Directory",
  description:
    "Browse Yogakshema Sabha upasabhas across all 14 districts of Kerala.",
};

async function getUpasabhas(): Promise<Upasabha[]> {
  try {
    const admin = supabaseAdmin();
    const { data } = await admin
      .from("upasabhas")
      .select("*")
      .in("status", ["approved", "active"])
      .order("name", { ascending: true });
    return (data as Upasabha[] | null) ?? [];
  } catch {
    return [];
  }
}

export default async function UpasabhasDirectoryPage() {
  const upasabhas = await getUpasabhas();

  const byDistrict = new Map<District, Upasabha[]>();
  DISTRICTS.forEach((d) => byDistrict.set(d, []));
  for (const u of upasabhas) {
    byDistrict.get(u.district)?.push(u);
  }

  return (
    <div className="section py-16 sm:py-20">
      <header className="mb-12">
        <span className="badge-info">Directory</span>
        <h1 className="mt-4 text-4xl font-bold text-gray-900">
          Upasabhas across Kerala
        </h1>
        <p className="mt-3 max-w-2xl text-gray-600">
          {upasabhas.length > 0
            ? `${upasabhas.length} upasabha${upasabhas.length === 1 ? "" : "s"} active across the state.`
            : "Upasabhas will appear here once they are registered and approved."}
        </p>
      </header>

      <div className="space-y-12">
        {DISTRICTS.map((district) => {
          const list = byDistrict.get(district) ?? [];
          return (
            <section key={district} id={district}>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-gray-900">{district}</h2>
                <span className="badge-info">{list.length}</span>
              </div>

              {list.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-sabha-200 bg-sabha-50/40 px-4 py-6 text-sm text-gray-500">
                  No upasabhas registered in {district} yet.
                </p>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((u) => (
                    <Link
                      key={u.id}
                      href={`/upasabha/${u.slug}`}
                      className="card-hover flex flex-col"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                          <Building2 className="h-5 w-5" />
                        </span>
                        <ArrowRight className="h-4 w-4 text-gray-300" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-gray-900">
                        {u.name}
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-gray-500">
                        <MapPin className="h-3.5 w-3.5 text-sabha-600" />
                        {u.district}
                      </p>
                      <div className="mt-3 space-y-1 text-sm text-gray-600">
                        {u.president_name ? (
                          <p>President: {u.president_name}</p>
                        ) : null}
                        {u.phone ? (
                          <p className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-sabha-600" />
                            {u.phone}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
