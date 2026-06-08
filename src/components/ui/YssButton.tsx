"use client";
import { useRouter } from "next/navigation";

interface Props { href?: string }

export default function YssButton({ href = "/member/profile" }: Props) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(href)}
      className="fixed bottom-5 right-5 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-sabha-600 text-[10px] font-bold tracking-widest text-white shadow-lg hover:bg-sabha-700 active:scale-95 transition-transform"
      title="Preferences"
    >
      YSS
    </button>
  );
}
