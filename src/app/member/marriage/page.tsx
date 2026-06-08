"use client";
import { useState, useEffect } from "react";
import { createBrowserClient } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import { Heart, Loader2, GraduationCap, Briefcase, Share2, Lock } from "lucide-react";
import toast from "react-hot-toast";

type Listing = {
  id: string; gender: string | null; dob: string | null; gotra: string | null;
  qualification: string | null; profession: string | null; about: string | null;
  is_active: boolean; created_at: string;
  upasabha: { name: string; district: string } | null;
};

export default function MarriagePage() {
  const supabase = createBrowserClient();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [optedIn, setOptedIn] = useState<boolean | null>(null);
  const [optingIn, setOptingIn] = useState(false);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [interests, setInterests] = useState<Set<string>>(new Set());
  const [acting, setActing] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "male" | "female">("all");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: family } = await supabase.from("families").select("id, marriage_opted_in").eq("user_id", user.id).maybeSingle();
      if (family) {
        setFamilyId(family.id);
        const opted = (family as Record<string, unknown>).marriage_opted_in as boolean ?? false;
        setOptedIn(opted);
        if (opted) {
          fetch("/api/upasabha/marriage")
            .then(r => r.json())
            .then(data => { setListings(Array.isArray(data) ? data : []); });
        }
      }
      setLoading(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function optIn() {
    setOptingIn(true);
    const res = await fetch("/api/member/family-prefs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marriage_opted_in: true }),
    });
    if (res.ok) {
      setOptedIn(true);
      // Fetch listings now
      fetch("/api/upasabha/marriage")
        .then(r => r.json())
        .then(data => setListings(Array.isArray(data) ? data : []));
      toast.success("You are now part of the marriage portal.");
    } else {
      toast.error("Failed to enable. Please try again.");
    }
    setOptingIn(false);
  }

  async function expressInterest(listingId: string) {
    setActing(listingId);
    const res = await fetch("/api/upasabha/marriage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "interest", listing_id: listingId }),
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error ?? "Failed"); setActing(null); return; }
    setInterests(prev => new Set([...prev, listingId]));
    toast.success("Interest expressed. Contact details shared when mutual.");
    setActing(null);
  }

  function shareOnWhatsApp(listing: Listing) {
    const upasabhaName = (listing.upasabha as {name?: string} | null)?.name ?? "Yogakshema Sabha";
    const age = listing.dob ? `${new Date().getFullYear() - new Date(listing.dob).getFullYear()} years` : "";
    const parts = [
      `🌸 *Marriage Listing — ${upasabhaName}*`,
      `*${listing.gender === "male" ? "Groom" : "Bride"}*${age ? ` · ${age}` : ""}`,
      listing.gotra ? `Gotra: ${listing.gotra}` : "",
      listing.qualification ? `Qualification: ${listing.qualification}` : "",
      listing.profession ? `Profession: ${listing.profession}` : "",
      listing.about ? `\n${listing.about}` : "",
      `\n— View on Yogakshema Sabha portal`,
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(parts)}`, "_blank");
  }

  const filtered = listings.filter(l => filter === "all" || l.gender === filter);

  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sabha-600" /></div>;

  // Opt-in gate
  if (optedIn === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-pink-100 mb-5">
          <Lock className="h-7 w-7 text-pink-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Marriage Portal</h1>
        <p className="max-w-md text-gray-500 mb-2">
          The marriage portal is opt-in only. Your family&apos;s information will be visible to other opted-in members statewide.
          Contact details are only revealed when both parties express interest.
        </p>
        <p className="max-w-md text-sm text-gray-400 mb-6">
          You can opt out at any time from your family profile settings.
        </p>
        <button
          onClick={optIn}
          disabled={optingIn || !familyId}
          className="btn-primary px-8 py-3 text-base"
        >
          {optingIn ? <><Loader2 className="h-4 w-4 animate-spin" /> Enabling…</> : <><Heart className="h-4 w-4" /> Enable Marriage Portal</>}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Marriage Portal</h1>
          <p className="mt-1 text-sm text-gray-500">Active listings from opted-in families statewide. Contact details revealed only on mutual interest.</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1 gap-1 w-fit">
        {(["all", "male", "female"] as const).map(g => (
          <button key={g} onClick={() => setFilter(g)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors ${filter === g ? "bg-white shadow-sm text-sabha-700" : "text-gray-500 hover:text-gray-700"}`}>
            {g === "all" ? "All" : g === "male" ? "Groom" : "Bride"}
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <div className="card text-center py-12 text-sm text-gray-400">No listings matching this filter</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => (
            <div key={l.id} className="card space-y-3">
              <div className="flex items-center justify-between">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${l.gender === "male" ? "bg-blue-100 text-blue-700" : "bg-pink-100 text-pink-700"}`}>
                  {l.gender === "male" ? "Groom" : "Bride"}
                </span>
                <span className="text-xs text-gray-400">{(l.upasabha as {name?: string} | null)?.name ?? "—"}</span>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600">
                {l.dob && <p>Age: {new Date().getFullYear() - new Date(l.dob).getFullYear()} years</p>}
                {l.gotra && <p>Gotra: {l.gotra}</p>}
                {l.qualification && <p className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-gray-400" /> {l.qualification}</p>}
                {l.profession && <p className="flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5 text-gray-400" /> {l.profession}</p>}
                {l.about && <p className="text-xs text-gray-500 line-clamp-2 mt-1">{l.about}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => expressInterest(l.id)}
                  disabled={interests.has(l.id) || acting === l.id}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${interests.has(l.id) ? "bg-green-50 text-green-700 border border-green-200" : "btn-primary"}`}
                >
                  {acting === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
                  {interests.has(l.id) ? "Interested" : "Express Interest"}
                </button>
                <button
                  onClick={() => shareOnWhatsApp(l)}
                  className="flex items-center justify-center rounded-lg border border-gray-200 px-3 py-2 text-gray-500 hover:bg-gray-50"
                  title="Share on WhatsApp"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
