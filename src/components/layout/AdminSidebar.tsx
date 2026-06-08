"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/upasabhas", label: "Upasabhas", icon: Building2 },
];

export default function AdminSidebar({ adminName }: { adminName?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function signOut() {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    router.replace("/auth/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {LINKS.map((link) => {
        const active = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
              active
                ? "bg-sabha-100 text-sabha-800"
                : "text-gray-600 hover:bg-sabha-50 hover:text-sabha-700",
            )}
          >
            <link.icon className="h-5 w-5" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <Link href="/admin/dashboard" className="flex items-center gap-2 px-1 py-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sabha-600 text-sm font-bold text-white">
        YS
      </span>
      <div className="leading-tight">
        <p className="text-sm font-bold text-gray-900">State Admin</p>
        <p className="text-xs text-gray-500">Yogakshema Sabha</p>
      </div>
    </Link>
  );

  const footer = (
    <div className="border-t border-gray-100 pt-3">
      {adminName ? (
        <p className="px-3 pb-2 text-xs text-gray-500">
          Signed in as{" "}
          <span className="font-medium text-gray-700">{adminName}</span>
        </p>
      ) : null}
      <button
        type="button"
        onClick={signOut}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-600"
      >
        <LogOut className="h-5 w-5" />
        Sign out
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        {brand}
        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-b border-gray-200 bg-white px-4 py-4 lg:hidden">
          {nav}
          <div className="mt-3">{footer}</div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 border-r border-gray-200 bg-white p-4 lg:flex">
        {brand}
        {nav}
        {footer}
      </aside>
    </>
  );
}
