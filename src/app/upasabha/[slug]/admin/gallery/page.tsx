import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@/lib/supabase";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import GalleryDeleteButton from "./GalleryDeleteButton";

interface Props { params: Promise<{ slug: string }> }

export default async function GalleryAdminPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = supabaseAdmin();
  const { data: adminRow } = await admin.from("admin_users").select("upasabha_id").eq("user_id", user!.id).single();
  const { data: items } = await admin.from("gallery_items")
    .select("*").eq("upasabha_id", adminRow?.upasabha_id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gallery</h1>
          <p className="mt-1 text-sm text-gray-500">Photos visible to members of your upasabha.</p>
        </div>
        <Link href={`/upasabha/${slug}/admin/gallery/upload`} className="btn-primary gap-2">
          <Plus className="h-4 w-4" /> Upload Photos
        </Link>
      </div>

      {!items?.length ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-20 text-center">
          <p className="text-sm text-gray-400">No photos uploaded yet.</p>
          <Link href={`/upasabha/${slug}/admin/gallery/upload`} className="mt-3 text-sm font-medium text-sabha-600 hover:underline">Upload your first photo</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="aspect-video w-full overflow-hidden bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image_url} alt={item.caption ?? ""} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              </div>
              <div className="p-3">
                {item.caption && <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.caption}</p>}
                {(item as Record<string, unknown>).event_name && <p className="text-xs text-gray-500 mt-0.5">{(item as Record<string, unknown>).event_name as string}</p>}
                <p className="mt-1 text-xs text-gray-400">{formatDate(item.created_at)}</p>
              </div>
              <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <GalleryDeleteButton itemId={item.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
