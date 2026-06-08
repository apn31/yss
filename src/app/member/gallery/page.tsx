import { createServerClient } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/utils";
import { Images } from "lucide-react";

export default async function MemberGalleryPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const admin = supabaseAdmin();
  const { data: family } = await admin.from("families").select("upasabha_id, status").eq("user_id", user!.id).maybeSingle();

  if (!family || family.status !== "approved") {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Images className="h-12 w-12 text-gray-300 mb-4" />
        <p className="text-gray-500">Gallery is available to approved members.</p>
      </div>
    );
  }

  const { data: items } = await admin.from("gallery_items")
    .select("*").eq("upasabha_id", family.upasabha_id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Gallery</h1>

      {!items?.length ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-24 text-center">
          <Images className="h-12 w-12 text-gray-300 mb-4" />
          <p className="text-sm text-gray-400">No photos have been added yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="group overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="aspect-video w-full overflow-hidden bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image_url} alt={item.caption ?? ""} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              </div>
              <div className="p-3">
                {item.caption && <p className="text-sm font-medium text-gray-900 line-clamp-2">{item.caption}</p>}
                {(item as Record<string, unknown>).event_name && (
                  <p className="mt-0.5 text-xs text-sabha-600 font-medium">{(item as Record<string, unknown>).event_name as string}</p>
                )}
                <p className="mt-1 text-xs text-gray-400">
                  {(item as Record<string, unknown>).taken_at
                    ? formatDate((item as Record<string, unknown>).taken_at as string)
                    : formatDate(item.created_at)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
