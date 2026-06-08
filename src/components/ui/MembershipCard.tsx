"use client";

import { Member, Family, Upasabha } from "@/types";
import { formatDate } from "@/lib/utils";

interface Props {
  member: Pick<Member, "name" | "member_id" | "gender" | "dob" | "status">;
  family: Pick<Family, "illam_name" | "gotra" | "village">;
  upasabha: Pick<Upasabha, "name" | "district">;
}

export default function MembershipCard({ member, family, upasabha }: Props) {
  const isActive = member.status === "approved";

  return (
    <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-sabha-700 via-sabha-600 to-sabha-500 p-5 text-white shadow-xl">
      {/* Decorative circles */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-white/10" />

      {/* Header */}
      <div className="relative mb-4 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-xs font-bold backdrop-blur-sm">
            YS
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sabha-100">
              Yogakshema Sabha
            </p>
            <p className="text-[11px] text-sabha-200">Member Identity Card</p>
          </div>
        </div>

        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
            isActive ? "bg-green-400/30 text-green-200" : "bg-yellow-400/30 text-yellow-200"
          }`}
        >
          {isActive ? "Active" : member.status}
        </span>
      </div>

      {/* Member info */}
      <div className="relative space-y-0.5">
        <p className="text-lg font-bold leading-tight">{member.name}</p>
        <p className="text-sm text-sabha-200">{family.illam_name} Illam</p>
      </div>

      {/* Divider */}
      <div className="relative my-3 border-t border-white/20" />

      {/* Details grid */}
      <div className="relative grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <p className="text-sabha-300">Member ID</p>
          <p className="font-mono font-semibold">
            {member.member_id ?? "Pending"}
          </p>
        </div>
        <div>
          <p className="text-sabha-300">Gotra</p>
          <p className="font-medium">{family.gotra}</p>
        </div>
        <div>
          <p className="text-sabha-300">Upasabha</p>
          <p className="font-medium">{upasabha.name}</p>
        </div>
        <div>
          <p className="text-sabha-300">District</p>
          <p className="font-medium">{upasabha.district}</p>
        </div>
        {member.dob && (
          <div>
            <p className="text-sabha-300">Date of Birth</p>
            <p className="font-medium">{formatDate(member.dob)}</p>
          </div>
        )}
        <div>
          <p className="text-sabha-300">Village</p>
          <p className="font-medium">{family.village}</p>
        </div>
      </div>

      {/* QR placeholder — install qrcode.react and replace this block */}
      <div className="relative mt-4 flex items-end justify-between">
        <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-white/30 bg-white/10 p-1.5">
          <QRPlaceholder value={member.member_id ?? "pending"} />
        </div>
        <p className="text-right text-[10px] leading-tight text-sabha-300">
          Yogakshema Namboodiri<br />Sabha, Kerala
        </p>
      </div>
    </div>
  );
}

/* Minimal inline QR grid — encodes a short string into a visual grid.
   Replace with <QRCodeSVG value={...} /> from qrcode.react for a real QR code. */
function QRPlaceholder({ value }: { value: string }) {
  const size = 7;
  // Deterministic noise seeded from the value string.
  const cells = Array.from({ length: size * size }, (_, i) => {
    const charCode = value.charCodeAt(i % value.length) + i;
    return (charCode * 2654435761) % 256 < 128;
  });
  // Fixed-position finder pattern corners (always dark).
  const finderIdx = new Set([0, 1, 2, 7, 14, 6, 13, 20, 42, 43, 44, 45, 46, 47, 48]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full" shapeRendering="crispEdges">
      {cells.map((dark, i) => (
        <rect
          key={i}
          x={i % size}
          y={Math.floor(i / size)}
          width={1}
          height={1}
          fill={finderIdx.has(i) || dark ? "white" : "transparent"}
        />
      ))}
    </svg>
  );
}
